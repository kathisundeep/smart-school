import { Router } from 'express';
import { authMiddleware, requirePermission } from '../middleware/auth';
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';

const router = Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadPath = path.join(process.cwd(), 'uploads', 'media');
    await fs.mkdir(uploadPath, { recursive: true });
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB max file size
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|mp4|avi|mov|pdf|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

// Get all media files/folders
router.get('/', authMiddleware, requirePermission('media.read'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { 
      page = 1, 
      limit = 20, 
      folderId, 
      type, 
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc' 
    } = req.query;
    
    const where: any = {};
    
    if (folderId) {
      where.folderId = Number(folderId);
    } else {
      where.folderId = null; // Root level
    }
    
    if (type) {
      where.type = type;
    }
    
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } }
      ];
    }
    
    const skip = (Number(page) - 1) * Number(limit);
    
    // Get folders and files separately
    const [folders, files, totalFolders, totalFiles] = await Promise.all([
      prisma.mediaFolder.findMany({
        where: { parentId: folderId ? Number(folderId) : null },
        include: {
          createdBy: {
            select: {
              id: true,
              name: true,
              email: true,
              profilePicture: true
            }
          },
          _count: {
            select: {
              files: true,
              subFolders: true
            }
          }
        },
        orderBy: { name: 'asc' }
      }),
      prisma.mediaFile.findMany({
        where,
        skip,
        take: Number(limit),
        include: {
          uploadedBy: {
            select: {
              id: true,
              name: true,
              email: true,
              profilePicture: true
            }
          },
          folder: true,
          tags: true
        },
        orderBy: { [sortBy]: sortOrder }
      }),
      prisma.mediaFolder.count({ 
        where: { parentId: folderId ? Number(folderId) : null } 
      }),
      prisma.mediaFile.count({ where })
    ]);
    
    res.json({
      success: true,
      data: {
        folders,
        files,
        currentFolder: folderId ? await prisma.mediaFolder.findUnique({
          where: { id: Number(folderId) },
          include: {
            parent: true
          }
        }) : null
      },
      pagination: {
        page: Number(page),
        limit: Number(limit),
        totalFiles,
        totalFolders,
        totalPages: Math.ceil(totalFiles / Number(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching media:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get albums (showcase)
router.get('/albums', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { page = 1, limit = 12, search, isPublic } = req.query;
    
    const where: any = {};
    
    if (isPublic !== undefined) {
      where.isPublic = isPublic === 'true';
    }
    
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } }
      ];
    }
    
    const skip = (Number(page) - 1) * Number(limit);
    
    const [albums, total] = await Promise.all([
      prisma.album.findMany({
        where,
        skip,
        take: Number(limit),
        include: {
          createdBy: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          coverImage: true,
          _count: {
            select: {
              files: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.album.count({ where })
    ]);
    
    res.json({
      success: true,
      data: albums,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching albums:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get single album
router.get('/albums/:id', authMiddleware, async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const album = await prisma.album.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        files: {
          include: {
            file: {
              include: {
                uploadedBy: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    profilePicture: true
                  }
                }
              }
            }
          },
          orderBy: { order: 'asc' }
        },
        coverImage: true
      }
    });
    
    if (!album) {
      return res.status(404).json({ error: 'Album not found', success: false });
    }
    
    res.json({ success: true, data: album });
  } catch (error) {
    console.error('Error fetching album:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Create album
router.post('/albums', authMiddleware, requirePermission('media.create'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { name, description, isPublic = false, coverImageId } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Album name is required', success: false });
    }
    
    const album = await prisma.album.create({
      data: {
        name,
        description,
        isPublic,
        coverImageId: coverImageId ? Number(coverImageId) : undefined,
        createdById: req.user.sub
      },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        coverImage: true
      }
    });
    
    res.status(201).json({ success: true, data: album });
  } catch (error) {
    console.error('Error creating album:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Add files to album
router.post('/albums/:id/files', authMiddleware, requirePermission('media.create'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { fileIds } = req.body;
    
    if (!fileIds || !Array.isArray(fileIds)) {
      return res.status(400).json({ 
        error: 'File IDs array is required', 
        success: false 
      });
    }
    
    const album = await prisma.album.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!album) {
      return res.status(404).json({ error: 'Album not found', success: false });
    }
    
    // Get current max order
    const maxOrder = await prisma.albumFile.aggregate({
      where: { albumId: Number(req.params.id) },
      _max: { order: true }
    });
    
    let currentOrder = (maxOrder._max.order || 0) + 1;
    
    // Add files to album
    const albumFiles = await prisma.albumFile.createMany({
      data: fileIds.map((fileId: number) => ({
        albumId: Number(req.params.id),
        fileId,
        order: currentOrder++
      }))
    });
    
    res.json({
      success: true,
      message: `Added ${albumFiles.count} files to album`
    });
  } catch (error) {
    console.error('Error adding files to album:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Upload media file
router.post('/upload', authMiddleware, requirePermission('media.create'), upload.single('file'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded', success: false });
    }
    
    const { 
      title = req.file.originalname, 
      description, 
      folderId,
      tags,
      isPublic = false 
    } = req.body;
    
    // Determine file type
    const ext = path.extname(req.file.originalname).toLowerCase();
    let type = 'document';
    if (['.jpg', '.jpeg', '.png', '.gif'].includes(ext)) {
      type = 'image';
    } else if (['.mp4', '.avi', '.mov'].includes(ext)) {
      type = 'video';
    }
    
    // Create media file record
    const mediaFile = await prisma.mediaFile.create({
      data: {
        title,
        description,
        fileName: req.file.filename,
        originalName: req.file.originalname,
        filePath: `/uploads/media/${req.file.filename}`,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        type,
        isPublic,
        folderId: folderId ? Number(folderId) : undefined,
        uploadedById: req.user.sub,
        metadata: {
          dimensions: req.body.dimensions,
          duration: req.body.duration
        }
      },
      include: {
        uploadedBy: {
          select: {
            id: true,
            name: true,
            email: true,
            profilePicture: true
          }
        }
      }
    });
    
    // Add tags if provided
    if (tags && Array.isArray(tags)) {
      await Promise.all(tags.map(async (tagName: string) => {
        // Find or create tag
        let tag = await prisma.mediaTag.findUnique({
          where: { name: tagName }
        });
        
        if (!tag) {
          tag = await prisma.mediaTag.create({
            data: { name: tagName }
          });
        }
        
        // Link tag to file
        await prisma.mediaFileTag.create({
          data: {
            fileId: mediaFile.id,
            tagId: tag.id
          }
        });
      }));
    }
    
    res.status(201).json({ success: true, data: mediaFile });
  } catch (error) {
    console.error('Error uploading media:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Create folder
router.post('/folders', authMiddleware, requirePermission('media.create'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { name, description, parentId } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Folder name is required', success: false });
    }
    
    const folder = await prisma.mediaFolder.create({
      data: {
        name,
        description,
        parentId: parentId ? Number(parentId) : undefined,
        createdById: req.user.sub
      },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        parent: true
      }
    });
    
    res.status(201).json({ success: true, data: folder });
  } catch (error) {
    console.error('Error creating folder:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Update media file
router.put('/:id', authMiddleware, requirePermission('media.update'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const { title, description, folderId, isPublic, tags } = req.body;
    
    const updated = await prisma.mediaFile.update({
      where: { id: Number(req.params.id) },
      data: {
        title,
        description,
        folderId: folderId !== undefined ? (folderId ? Number(folderId) : null) : undefined,
        isPublic
      },
      include: {
        uploadedBy: {
          select: {
            id: true,
            name: true,
            email: true,
            profilePicture: true
          }
        },
        folder: true,
        tags: true
      }
    });
    
    // Update tags if provided
    if (tags && Array.isArray(tags)) {
      // Remove existing tags
      await prisma.mediaFileTag.deleteMany({
        where: { fileId: Number(req.params.id) }
      });
      
      // Add new tags
      await Promise.all(tags.map(async (tagName: string) => {
        let tag = await prisma.mediaTag.findUnique({
          where: { name: tagName }
        });
        
        if (!tag) {
          tag = await prisma.mediaTag.create({
            data: { name: tagName }
          });
        }
        
        await prisma.mediaFileTag.create({
          data: {
            fileId: Number(req.params.id),
            tagId: tag.id
          }
        });
      }));
    }
    
    res.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating media file:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Delete media file
router.delete('/:id', authMiddleware, requirePermission('media.delete'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const mediaFile = await prisma.mediaFile.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!mediaFile) {
      return res.status(404).json({ error: 'Media file not found', success: false });
    }
    
    // Delete physical file
    const filePath = path.join(process.cwd(), mediaFile.filePath);
    try {
      await fs.unlink(filePath);
    } catch (err) {
      console.error('Error deleting physical file:', err);
    }
    
    // Delete database record
    await prisma.mediaFile.delete({
      where: { id: Number(req.params.id) }
    });
    
    res.json({ success: true, message: 'Media file deleted' });
  } catch (error) {
    console.error('Error deleting media file:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Share media file
router.post('/:id/share', authMiddleware, requirePermission('media.share'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { expiresIn = 7 } = req.body; // Days
    
    const mediaFile = await prisma.mediaFile.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!mediaFile) {
      return res.status(404).json({ error: 'Media file not found', success: false });
    }
    
    // Generate share token
    const shareToken = Math.random().toString(36).substring(2) + Date.now().toString(36);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expiresIn);
    
    const share = await prisma.mediaShare.create({
      data: {
        fileId: Number(req.params.id),
        token: shareToken,
        expiresAt,
        createdById: req.user.sub
      }
    });
    
    const shareUrl = `${process.env.BASE_URL}/api/media/shared/${shareToken}`;
    
    res.json({
      success: true,
      data: {
        shareUrl,
        token: shareToken,
        expiresAt
      }
    });
  } catch (error) {
    console.error('Error sharing media file:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Access shared media file (public endpoint - requires tenant middleware on the router level)
router.get('/shared/:token', async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const share = await prisma.mediaShare.findUnique({
      where: { token: req.params.token },
      include: {
        file: true
      }
    });
    
    if (!share) {
      return res.status(404).json({ error: 'Invalid share link', success: false });
    }
    
    if (new Date() > share.expiresAt) {
      return res.status(410).json({ error: 'Share link has expired', success: false });
    }
    
    // Update access count
    await prisma.mediaShare.update({
      where: { id: share.id },
      data: { 
        accessCount: share.accessCount + 1,
        lastAccessedAt: new Date()
      }
    });
    
    // Send file
    const filePath = path.join(process.cwd(), share.file.filePath);
    res.sendFile(filePath);
  } catch (error) {
    console.error('Error accessing shared media:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

export default router;