import { Router } from 'express';
import { authMiddleware, requirePermission } from '../middleware/auth';

const router = Router();

// Get all books
router.get('/books', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { 
      page = 1, 
      limit = 20, 
      search,
      category,
      available
    } = req.query;
    
    const where: any = {};
    
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { author: { contains: search } },
        { isbn: { contains: search } }
      ];
    }
    
    if (category) {
      where.category = category;
    }
    
    if (available === 'true') {
      where.availableCopies = { gt: 0 };
    }
    
    const skip = (Number(page) - 1) * Number(limit);
    
    const [books, total] = await Promise.all([
      prisma.book.findMany({
        where,
        skip,
        take: Number(limit),
        include: {
          _count: {
            select: {
              borrowRecords: {
                where: { status: 'borrowed' }
              }
            }
          }
        },
        orderBy: { title: 'asc' }
      }),
      prisma.book.count({ where })
    ]);
    
    res.json({
      success: true,
      data: books,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching books:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get single book
router.get('/books/:id', authMiddleware, async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const book = await prisma.book.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        borrowRecords: {
          include: {
            borrower: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          },
          orderBy: { borrowDate: 'desc' }
        }
      }
    });
    
    if (!book) {
      return res.status(404).json({ error: 'Book not found', success: false });
    }
    
    res.json({ success: true, data: book });
  } catch (error) {
    console.error('Error fetching book:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Create book
router.post('/books', authMiddleware, requirePermission('library.create'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const {
      isbn,
      title,
      author,
      publisher,
      edition,
      category,
      totalCopies = 1,
      location,
      price,
      purchaseDate
    } = req.body;
    
    if (!title || !author) {
      return res.status(400).json({ 
        error: 'Title and author are required', 
        success: false 
      });
    }
    
    const book = await prisma.book.create({
      data: {
        isbn,
        title,
        author,
        publisher,
        edition,
        category,
        totalCopies: Number(totalCopies),
        availableCopies: Number(totalCopies),
        location,
        price: price ? Number(price) : undefined,
        purchaseDate: purchaseDate ? new Date(purchaseDate) : undefined
      }
    });
    
    res.status(201).json({ 
      success: true, 
      data: book,
      message: 'Book added successfully'
    });
  } catch (error) {
    console.error('Error creating book:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Borrow book
router.post('/books/:id/borrow', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { dueDate, borrowerId } = req.body;
    
    const book = await prisma.book.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!book) {
      return res.status(404).json({ error: 'Book not found', success: false });
    }
    
    if (book.availableCopies <= 0) {
      return res.status(400).json({ 
        error: 'No copies available', 
        success: false 
      });
    }
    
    const finalBorrowerId = borrowerId || req.user.sub;
    
    // Check if user already has this book
    const existingBorrow = await prisma.bookBorrow.findFirst({
      where: {
        bookId: Number(req.params.id),
        borrowerId: finalBorrowerId,
        status: 'borrowed'
      }
    });
    
    if (existingBorrow) {
      return res.status(400).json({ 
        error: 'Book already borrowed by this user', 
        success: false 
      });
    }
    
    // Create borrow record and update book
    const [borrowRecord] = await prisma.$transaction([
      prisma.bookBorrow.create({
        data: {
          bookId: Number(req.params.id),
          borrowerId: finalBorrowerId,
          dueDate: new Date(dueDate || Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days default
          issuedById: req.user.sub
        },
        include: {
          borrower: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          book: {
            select: {
              id: true,
              title: true,
              author: true
            }
          }
        }
      }),
      prisma.book.update({
        where: { id: Number(req.params.id) },
        data: {
          availableCopies: { decrement: 1 }
        }
      })
    ]);
    
    res.status(201).json({ 
      success: true, 
      data: borrowRecord,
      message: 'Book borrowed successfully'
    });
  } catch (error) {
    console.error('Error borrowing book:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Return book
router.post('/books/:id/return', authMiddleware, requirePermission('library.issue'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { borrowRecordId, fine = 0 } = req.body;
    
    const borrowRecord = await prisma.bookBorrow.findUnique({
      where: { id: Number(borrowRecordId) },
      include: {
        book: true,
        borrower: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });
    
    if (!borrowRecord) {
      return res.status(404).json({ error: 'Borrow record not found', success: false });
    }
    
    if (borrowRecord.status !== 'borrowed') {
      return res.status(400).json({ 
        error: 'Book is not currently borrowed', 
        success: false 
      });
    }
    
    // Update borrow record and book availability
    const [updatedRecord] = await prisma.$transaction([
      prisma.bookBorrow.update({
        where: { id: Number(borrowRecordId) },
        data: {
          returnDate: new Date(),
          fine: Number(fine),
          status: 'returned',
          returnedById: req.user.sub
        },
        include: {
          borrower: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          book: {
            select: {
              id: true,
              title: true,
              author: true
            }
          }
        }
      }),
      prisma.book.update({
        where: { id: borrowRecord.bookId },
        data: {
          availableCopies: { increment: 1 }
        }
      })
    ]);
    
    res.json({ 
      success: true, 
      data: updatedRecord,
      message: 'Book returned successfully'
    });
  } catch (error) {
    console.error('Error returning book:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get borrowed books for user
router.get('/my-books', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const borrowedBooks = await prisma.bookBorrow.findMany({
      where: {
        borrowerId: req.user.sub,
        status: 'borrowed'
      },
      include: {
        book: true,
        issuedBy: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: { dueDate: 'asc' }
    });
    
    res.json({ success: true, data: borrowedBooks });
  } catch (error) {
    console.error('Error fetching borrowed books:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get overdue books
router.get('/overdue', authMiddleware, requirePermission('library.read'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const overdueBooks = await prisma.bookBorrow.findMany({
      where: {
        status: 'borrowed',
        dueDate: {
          lt: new Date()
        }
      },
      include: {
        book: true,
        borrower: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true
          }
        }
      },
      orderBy: { dueDate: 'asc' }
    });
    
    res.json({ success: true, data: overdueBooks });
  } catch (error) {
    console.error('Error fetching overdue books:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Library statistics
router.get('/stats', authMiddleware, requirePermission('library.read'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const [
      totalBooks,
      totalBorrowed,
      totalOverdue,
      totalMembers
    ] = await Promise.all([
      prisma.book.aggregate({
        _sum: { totalCopies: true }
      }),
      prisma.bookBorrow.count({
        where: { status: 'borrowed' }
      }),
      prisma.bookBorrow.count({
        where: {
          status: 'borrowed',
          dueDate: { lt: new Date() }
        }
      }),
      prisma.user.count({
        where: {
          OR: [
            { role: { name: 'STUDENT' } },
            { role: { name: 'TEACHER' } },
            { role: { name: 'STAFF' } }
          ]
        }
      })
    ]);
    
    res.json({
      success: true,
      data: {
        totalBooks: totalBooks._sum.totalCopies || 0,
        totalBorrowed,
        totalOverdue,
        totalMembers,
        availableBooks: (totalBooks._sum.totalCopies || 0) - totalBorrowed
      }
    });
  } catch (error) {
    console.error('Error fetching library stats:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

export default router;