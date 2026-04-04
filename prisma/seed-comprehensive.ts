import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting comprehensive database seed...');

  const hashedPassword = await bcrypt.hash('password123', 10);

  // Get existing data
  const school = await prisma.school.findFirst();
  if (!school) {
    throw new Error('School not found. Run basic seed first.');
  }

  const studentRole = await prisma.role.findFirst({ where: { name: 'STUDENT' } });
  const parentRole = await prisma.role.findFirst({ where: { name: 'PARENT' } });
  const teacherRole = await prisma.role.findFirst({ where: { name: 'TEACHER' } });

  if (!studentRole || !parentRole || !teacherRole) {
    throw new Error('Roles not found. Run basic seed first.');
  }

  // Get or create Class 5
  let class5 = await prisma.class.findFirst({ where: { name: 'Class 5' } });
  if (!class5) {
    class5 = await prisma.class.create({
      data: { name: 'Class 5', section: 'A', schoolId: school.id }
    });
  }

  // Get or create Class 6
  let class6 = await prisma.class.findFirst({ where: { name: 'Class 6' } });
  if (!class6) {
    class6 = await prisma.class.create({
      data: { name: 'Class 6', section: 'A', schoolId: school.id }
    });
  }

  // ============ CREATE SUBJECTS ============
  console.log('Creating subjects...');
  const subjectsData = [
    { name: 'Mathematics', code: 'MATH' },
    { name: 'English', code: 'ENG' },
    { name: 'Science', code: 'SCI' },
    { name: 'Social Studies', code: 'SST' },
    { name: 'Hindi', code: 'HIN' },
    { name: 'Computer Science', code: 'CS' },
    { name: 'Physical Education', code: 'PE' },
    { name: 'Art', code: 'ART' },
  ];

  const subjects: any[] = [];
  for (const subjectData of subjectsData) {
    const subject = await prisma.subject.upsert({
      where: { code: subjectData.code },
      update: {},
      create: subjectData
    });
    subjects.push(subject);
  }

  // ============ CREATE TEACHER ============
  console.log('Creating teacher...');
  let teacher = await prisma.user.findUnique({ where: { email: 'teacher@smartschool.demo' } });
  if (!teacher) {
    teacher = await prisma.user.create({
      data: {
        email: 'teacher@smartschool.demo',
        username: 'teacher',
        password: hashedPassword,
        name: 'Ms. Sarah Teacher',
        phone: '+91-9876543214',
        roleId: teacherRole.id,
      }
    });
  }

  // ============ CREATE PARENT ============
  console.log('Creating parent...');
  let parent = await prisma.user.findUnique({ where: { email: 'parent@smartschool.demo' } });
  if (!parent) {
    parent = await prisma.user.create({
      data: {
        email: 'parent@smartschool.demo',
        username: 'parent',
        password: hashedPassword,
        name: 'Mr. Robert Parent',
        phone: '+91-9876543218',
        roleId: parentRole.id,
      }
    });
  }

  // ============ CREATE STUDENTS ============
  console.log('Creating students...');

  // Student 1 - Alice
  let student1 = await prisma.user.findUnique({ where: { email: 'alice@smartschool.demo' } });
  if (!student1) {
    student1 = await prisma.user.create({
      data: {
        email: 'alice@smartschool.demo',
        username: 'alice.student',
        password: hashedPassword,
        name: 'Alice Parent',
        phone: '+91-9876543219',
        roleId: studentRole.id,
      }
    });
  }

  // Student 2 - Bob
  let student2 = await prisma.user.findUnique({ where: { email: 'bob@smartschool.demo' } });
  if (!student2) {
    student2 = await prisma.user.create({
      data: {
        email: 'bob@smartschool.demo',
        username: 'bob.student',
        password: hashedPassword,
        name: 'Bob Parent',
        phone: '+91-9876543220',
        roleId: studentRole.id,
      }
    });
  }

  // Create student profiles
  let studentProfile1 = await prisma.studentProfile.findUnique({ where: { userId: student1.id } });
  if (!studentProfile1) {
    studentProfile1 = await prisma.studentProfile.create({
      data: { userId: student1.id, classId: class5.id }
    });
  }

  let studentProfile2 = await prisma.studentProfile.findUnique({ where: { userId: student2.id } });
  if (!studentProfile2) {
    studentProfile2 = await prisma.studentProfile.create({
      data: { userId: student2.id, classId: class6.id }
    });
  }

  // ============ CREATE PARENT-STUDENT MAPPING ============
  console.log('Creating parent-student mapping...');

  const existingMapping1 = await prisma.parentStudentMapping.findUnique({
    where: { parentId_studentId: { parentId: parent.id, studentId: studentProfile1.id } }
  });
  if (!existingMapping1) {
    await prisma.parentStudentMapping.create({
      data: {
        parentId: parent.id,
        studentId: studentProfile1.id,
        relationship: 'father',
        isPrimary: true
      }
    });
  }

  const existingMapping2 = await prisma.parentStudentMapping.findUnique({
    where: { parentId_studentId: { parentId: parent.id, studentId: studentProfile2.id } }
  });
  if (!existingMapping2) {
    await prisma.parentStudentMapping.create({
      data: {
        parentId: parent.id,
        studentId: studentProfile2.id,
        relationship: 'father',
        isPrimary: true
      }
    });
  }

  // ============ CREATE ATTENDANCE DATA ============
  console.log('Creating attendance data...');

  const today = new Date();
  const dates = [];
  for (let i = 30; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    // Skip weekends
    if (date.getDay() !== 0 && date.getDay() !== 6) {
      dates.push(date);
    }
  }

  // Create attendance sessions and records for both students
  for (const date of dates.slice(-20)) { // Last 20 school days
    // Session for Class 5
    let session5 = await prisma.attendanceSession.findFirst({
      where: { classId: class5.id, date: { gte: new Date(date.setHours(0,0,0,0)), lt: new Date(date.setHours(23,59,59,999)) } }
    });

    if (!session5) {
      const sessionDate = new Date(date);
      sessionDate.setHours(8, 30, 0, 0);

      session5 = await prisma.attendanceSession.create({
        data: {
          classId: class5.id,
          date: sessionDate,
          takenById: teacher.id,
          status: 'completed',
          totalPresent: 1,
          totalAbsent: 0,
          totalLate: 0
        }
      });

      // Random attendance for Alice (mostly present)
      const isPresent = Math.random() > 0.15; // 85% attendance
      const isLate = isPresent && Math.random() > 0.8; // 20% chance of late if present

      await prisma.attendanceRecord.create({
        data: {
          sessionId: session5.id,
          studentId: studentProfile1.id,
          status: isPresent ? (isLate ? 'late' : 'present') : 'absent',
          timeIn: isPresent ? new Date(date.setHours(8, isLate ? 45 : 30, 0, 0)) : null,
          remarks: !isPresent ? 'Medical leave' : (isLate ? 'Late arrival - traffic' : null)
        }
      });
    }

    // Session for Class 6
    let session6 = await prisma.attendanceSession.findFirst({
      where: { classId: class6.id, date: { gte: new Date(date.setHours(0,0,0,0)), lt: new Date(date.setHours(23,59,59,999)) } }
    });

    if (!session6) {
      const sessionDate = new Date(date);
      sessionDate.setHours(8, 30, 0, 0);

      session6 = await prisma.attendanceSession.create({
        data: {
          classId: class6.id,
          date: sessionDate,
          takenById: teacher.id,
          status: 'completed',
          totalPresent: 1,
          totalAbsent: 0,
          totalLate: 0
        }
      });

      // Random attendance for Bob (slightly lower attendance)
      const isPresent = Math.random() > 0.2; // 80% attendance

      await prisma.attendanceRecord.create({
        data: {
          sessionId: session6.id,
          studentId: studentProfile2.id,
          status: isPresent ? 'present' : 'absent',
          timeIn: isPresent ? new Date(date.setHours(8, 30, 0, 0)) : null,
          remarks: !isPresent ? 'Sick leave' : null
        }
      });
    }
  }

  // ============ CREATE FEE CATEGORIES AND STRUCTURES ============
  console.log('Creating fee data...');

  const feeCategories = [
    { name: 'Tuition Fee', description: 'Monthly tuition fee', type: 'mandatory', schoolId: school.id },
    { name: 'Annual Fee', description: 'Annual admission and maintenance', type: 'mandatory', schoolId: school.id },
    { name: 'Transport Fee', description: 'School bus transport', type: 'optional', schoolId: school.id },
    { name: 'Lab Fee', description: 'Science lab usage', type: 'mandatory', schoolId: school.id },
    { name: 'Library Fee', description: 'Library membership', type: 'mandatory', schoolId: school.id },
    { name: 'Sports Fee', description: 'Sports and games', type: 'optional', schoolId: school.id },
  ];

  const createdCategories: any[] = [];
  for (const cat of feeCategories) {
    const existing = await prisma.feeCategory.findFirst({
      where: { name: cat.name, schoolId: school.id }
    });
    if (!existing) {
      const created = await prisma.feeCategory.create({ data: cat });
      createdCategories.push(created);
    } else {
      createdCategories.push(existing);
    }
  }

  // Create fee structures for each class
  const academicYear = '2024-25';
  const feeAmounts: Record<string, number> = {
    'Tuition Fee': 5000,
    'Annual Fee': 15000,
    'Transport Fee': 2000,
    'Lab Fee': 1500,
    'Library Fee': 500,
    'Sports Fee': 1000,
  };

  for (const category of createdCategories) {
    for (const classObj of [class5, class6]) {
      const dueDate = new Date();
      dueDate.setMonth(dueDate.getMonth() + 1);
      dueDate.setDate(10);

      const existing = await prisma.feeStructure.findFirst({
        where: { categoryId: category.id, classId: classObj.id, academicYear }
      });

      if (!existing) {
        await prisma.feeStructure.create({
          data: {
            categoryId: category.id,
            classId: classObj.id,
            amount: feeAmounts[category.name] || 1000,
            dueDate,
            academicYear
          }
        });
      }
    }
  }

  // Create some fee payments
  const tuitionCategory = createdCategories.find(c => c.name === 'Tuition Fee');
  if (tuitionCategory) {
    const feeStructure = await prisma.feeStructure.findFirst({
      where: { categoryId: tuitionCategory.id, classId: class5.id }
    });

    if (feeStructure) {
      const existingPayment = await prisma.feePayment.findFirst({
        where: { studentId: studentProfile1.id }
      });

      if (!existingPayment) {
        const payment = await prisma.feePayment.create({
          data: {
            studentId: studentProfile1.id,
            amount: 5000,
            paymentMethod: 'online',
            transactionId: 'TXN' + Date.now(),
            receiptNumber: 'RCP' + Date.now(),
            collectedById: teacher.id,
            status: 'completed',
            remarks: 'Tuition fee for January 2025'
          }
        });

        await prisma.feePaymentDetail.create({
          data: {
            paymentId: payment.id,
            feeStructureId: feeStructure.id,
            amount: 5000
          }
        });
      }
    }
  }

  // ============ CREATE HOMEWORK ============
  console.log('Creating homework data...');

  const homeworkData = [
    {
      title: 'Mathematics - Chapter 5 Exercise',
      details: 'Complete exercise 5.1 and 5.2 from the textbook. Show all working steps.',
      dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      classId: class5.id,
      userId: teacher.id
    },
    {
      title: 'English Essay Writing',
      details: 'Write a 500-word essay on "My Favorite Festival". Include introduction, body, and conclusion.',
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      classId: class5.id,
      userId: teacher.id
    },
    {
      title: 'Science Project - Solar System',
      details: 'Create a model of the solar system using thermocol balls. Label all planets.',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      classId: class5.id,
      userId: teacher.id
    },
    {
      title: 'Hindi - Poem Memorization',
      details: 'Learn and recite the poem "Veer Tum Badhe Chalo" from page 45.',
      dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
      classId: class5.id,
      userId: teacher.id
    },
    {
      title: 'Algebra - Linear Equations',
      details: 'Solve problems 1-15 from Chapter 6. Show step-by-step solutions.',
      dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      classId: class6.id,
      userId: teacher.id
    },
    {
      title: 'English - Book Review',
      details: 'Write a review of "The Jungle Book" covering plot, characters, and your opinion.',
      dueDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
      classId: class6.id,
      userId: teacher.id
    },
    {
      title: 'Social Studies - Map Work',
      details: 'Mark all states of India and their capitals on the outline map.',
      dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      classId: class6.id,
      userId: teacher.id
    },
  ];

  for (const hw of homeworkData) {
    const existing = await prisma.homework.findFirst({
      where: { title: hw.title, classId: hw.classId }
    });
    if (!existing) {
      const homework = await prisma.homework.create({ data: hw });

      // Add some submissions
      if (hw.classId === class5.id) {
        await prisma.homeworkSubmission.create({
          data: {
            homeworkId: homework.id,
            studentId: studentProfile1.id,
            content: 'Homework completed',
            submittedAt: new Date(),
            grade: Math.random() > 0.3 ? 'A' : 'B',
            feedback: 'Good work! Keep it up.',
            gradedAt: new Date(),
            gradedById: teacher.id
          }
        }).catch(() => {}); // Ignore if already exists
      }
      if (hw.classId === class6.id) {
        await prisma.homeworkSubmission.create({
          data: {
            homeworkId: homework.id,
            studentId: studentProfile2.id,
            content: 'Assignment submitted',
            submittedAt: new Date(),
            grade: Math.random() > 0.4 ? 'A' : 'B+',
            feedback: 'Well done!',
            gradedAt: new Date(),
            gradedById: teacher.id
          }
        }).catch(() => {}); // Ignore if already exists
      }
    }
  }

  // ============ CREATE EVENTS ============
  console.log('Creating events...');

  const eventsData = [
    {
      title: 'Annual Sports Day',
      description: 'Annual sports competition with various track and field events. Parents are welcome to attend.',
      type: 'extracurricular',
      startDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
      endDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000 + 6 * 60 * 60 * 1000),
      location: 'School Ground',
      isPublic: true,
      createdById: teacher.id,
      schoolId: school.id
    },
    {
      title: 'Parent-Teacher Meeting',
      description: 'Quarterly parent-teacher meeting to discuss student progress and address concerns.',
      type: 'meeting',
      startDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000),
      location: 'School Auditorium',
      isPublic: true,
      createdById: teacher.id,
      schoolId: school.id
    },
    {
      title: 'Science Exhibition',
      description: 'Students showcase their science projects. Best projects will be awarded.',
      type: 'academic',
      startDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
      endDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000 + 5 * 60 * 60 * 1000),
      location: 'Science Lab Building',
      isPublic: true,
      createdById: teacher.id,
      schoolId: school.id
    },
    {
      title: 'Republic Day Celebration',
      description: 'Flag hoisting ceremony followed by cultural programs.',
      type: 'holiday',
      startDate: new Date('2025-01-26T08:00:00'),
      endDate: new Date('2025-01-26T12:00:00'),
      location: 'School Ground',
      isAllDay: false,
      isPublic: true,
      createdById: teacher.id,
      schoolId: school.id
    },
    {
      title: 'Mid-Term Examinations',
      description: 'Mid-term examinations for all classes. Please ensure students are well prepared.',
      type: 'academic',
      startDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      endDate: new Date(Date.now() + 40 * 24 * 60 * 60 * 1000),
      isAllDay: true,
      isPublic: true,
      createdById: teacher.id,
      schoolId: school.id
    },
  ];

  for (const event of eventsData) {
    const existing = await prisma.event.findFirst({
      where: { title: event.title, schoolId: school.id }
    });
    if (!existing) {
      await prisma.event.create({ data: event });
    }
  }

  // ============ CREATE NOTIFICATIONS ============
  console.log('Creating notifications...');

  const notificationsData = [
    {
      title: 'Fee Payment Reminder',
      message: 'Tuition fee for February 2025 is due on 10th. Please make the payment to avoid late fees.',
      type: 'warning',
      userId: parent.id
    },
    {
      title: 'PTM Schedule',
      message: 'Parent-Teacher Meeting is scheduled for next Saturday. Your time slot: 10:00 AM - 10:30 AM',
      type: 'info',
      userId: parent.id
    },
    {
      title: 'Homework Submission',
      message: 'Alice has submitted Mathematics homework. Grade: A. Teacher feedback: Excellent work!',
      type: 'success',
      userId: parent.id
    },
    {
      title: 'Sports Day Registration',
      message: 'Last date to register for Annual Sports Day is approaching. Please register your children.',
      type: 'info',
      userId: parent.id
    },
    {
      title: 'Attendance Alert',
      message: 'Bob was marked absent on 20th January. Please inform the school if this was planned leave.',
      type: 'warning',
      userId: parent.id
    },
    {
      title: 'New Circular',
      message: 'New school circular regarding uniform guidelines has been published. Please check.',
      type: 'info',
      userId: parent.id
    },
    {
      title: 'Exam Schedule Published',
      message: 'Mid-term examination schedule has been published. Please check the timetable.',
      type: 'info',
      userId: parent.id
    },
  ];

  // Delete old notifications for parent
  await prisma.notification.deleteMany({ where: { userId: parent.id } });

  for (const notification of notificationsData) {
    await prisma.notification.create({ data: notification });
  }

  // ============ CREATE TRANSPORT DATA ============
  console.log('Creating transport data...');

  // Create transport route
  let route1 = await prisma.transportRoute.findFirst({ where: { name: 'Route A - North Zone' } });
  if (!route1) {
    route1 = await prisma.transportRoute.create({
      data: {
        name: 'Route A - North Zone',
        description: 'Covers North side residential areas',
        startLocation: 'Green Park',
        endLocation: 'Smart School',
        distance: 12.5,
        estimatedTime: 45,
        fee: 2000,
        isActive: true
      }
    });

    // Create route stops
    const stops = [
      { routeId: route1.id, stopName: 'Green Park', landmark: 'Near Green Park Metro', estimatedTime: '07:30', sequence: 1 },
      { routeId: route1.id, stopName: 'Model Town', landmark: 'Near Model Town Market', estimatedTime: '07:45', sequence: 2 },
      { routeId: route1.id, stopName: 'Civil Lines', landmark: 'Civil Lines Bus Stand', estimatedTime: '08:00', sequence: 3 },
      { routeId: route1.id, stopName: 'University Area', landmark: 'University Main Gate', estimatedTime: '08:15', sequence: 4 },
      { routeId: route1.id, stopName: 'Smart School', landmark: 'School Main Gate', estimatedTime: '08:30', sequence: 5 },
    ];

    for (const stop of stops) {
      await prisma.routeStop.create({ data: stop }).catch(() => {});
    }
  }

  let route2 = await prisma.transportRoute.findFirst({ where: { name: 'Route B - South Zone' } });
  if (!route2) {
    route2 = await prisma.transportRoute.create({
      data: {
        name: 'Route B - South Zone',
        description: 'Covers South side residential areas',
        startLocation: 'Saket',
        endLocation: 'Smart School',
        distance: 15.0,
        estimatedTime: 50,
        fee: 2500,
        isActive: true
      }
    });

    const stops2 = [
      { routeId: route2.id, stopName: 'Saket', landmark: 'Saket Metro Station', estimatedTime: '07:20', sequence: 1 },
      { routeId: route2.id, stopName: 'Malviya Nagar', landmark: 'Malviya Nagar Market', estimatedTime: '07:35', sequence: 2 },
      { routeId: route2.id, stopName: 'Hauz Khas', landmark: 'Hauz Khas Village', estimatedTime: '07:50', sequence: 3 },
      { routeId: route2.id, stopName: 'SDA', landmark: 'SDA Market', estimatedTime: '08:10', sequence: 4 },
      { routeId: route2.id, stopName: 'Smart School', landmark: 'School Main Gate', estimatedTime: '08:30', sequence: 5 },
    ];

    for (const stop of stops2) {
      await prisma.routeStop.create({ data: stop }).catch(() => {});
    }
  }

  // Create vehicles
  let vehicle1 = await prisma.vehicle.findFirst({ where: { vehicleNumber: 'DL-01-AB-1234' } });
  if (!vehicle1) {
    vehicle1 = await prisma.vehicle.create({
      data: {
        vehicleNumber: 'DL-01-AB-1234',
        type: 'bus',
        capacity: 40,
        driverName: 'Ramesh Kumar',
        driverPhone: '+91-9876500001',
        driverLicense: 'DL-1234567890',
        isActive: true
      }
    });
  }

  let vehicle2 = await prisma.vehicle.findFirst({ where: { vehicleNumber: 'DL-01-CD-5678' } });
  if (!vehicle2) {
    vehicle2 = await prisma.vehicle.create({
      data: {
        vehicleNumber: 'DL-01-CD-5678',
        type: 'bus',
        capacity: 35,
        driverName: 'Suresh Singh',
        driverPhone: '+91-9876500002',
        driverLicense: 'DL-0987654321',
        isActive: true
      }
    });
  }

  // Assign vehicles to routes
  await prisma.vehicleRoute.upsert({
    where: { vehicleId_routeId_academicYear: { vehicleId: vehicle1.id, routeId: route1.id, academicYear } },
    update: {},
    create: { vehicleId: vehicle1.id, routeId: route1.id, academicYear, isActive: true }
  });

  await prisma.vehicleRoute.upsert({
    where: { vehicleId_routeId_academicYear: { vehicleId: vehicle2.id, routeId: route2.id, academicYear } },
    update: {},
    create: { vehicleId: vehicle2.id, routeId: route2.id, academicYear, isActive: true }
  });

  // Assign students to transport
  await prisma.transportAssignment.upsert({
    where: { studentId_academicYear: { studentId: studentProfile1.id, academicYear } },
    update: {},
    create: {
      studentId: studentProfile1.id,
      routeId: route1.id,
      vehicleId: vehicle1.id,
      pickupTime: '07:45',
      academicYear,
      isActive: true
    }
  });

  await prisma.transportAssignment.upsert({
    where: { studentId_academicYear: { studentId: studentProfile2.id, academicYear } },
    update: {},
    create: {
      studentId: studentProfile2.id,
      routeId: route2.id,
      vehicleId: vehicle2.id,
      pickupTime: '07:35',
      academicYear,
      isActive: true
    }
  });

  // ============ CREATE TIMETABLE ============
  console.log('Creating timetable...');

  const timetableData = [
    // Monday
    { classId: class5.id, subjectId: subjects[0].id, teacherId: teacher.id, dayOfWeek: 1, startTime: '08:30', endTime: '09:15', roomNumber: '5A', academicYear },
    { classId: class5.id, subjectId: subjects[1].id, teacherId: teacher.id, dayOfWeek: 1, startTime: '09:15', endTime: '10:00', roomNumber: '5A', academicYear },
    { classId: class5.id, subjectId: subjects[2].id, teacherId: teacher.id, dayOfWeek: 1, startTime: '10:30', endTime: '11:15', roomNumber: 'Lab 1', academicYear },
    { classId: class5.id, subjectId: subjects[3].id, teacherId: teacher.id, dayOfWeek: 1, startTime: '11:15', endTime: '12:00', roomNumber: '5A', academicYear },
    // Tuesday
    { classId: class5.id, subjectId: subjects[4].id, teacherId: teacher.id, dayOfWeek: 2, startTime: '08:30', endTime: '09:15', roomNumber: '5A', academicYear },
    { classId: class5.id, subjectId: subjects[0].id, teacherId: teacher.id, dayOfWeek: 2, startTime: '09:15', endTime: '10:00', roomNumber: '5A', academicYear },
    { classId: class5.id, subjectId: subjects[5].id, teacherId: teacher.id, dayOfWeek: 2, startTime: '10:30', endTime: '11:15', roomNumber: 'Computer Lab', academicYear },
    { classId: class5.id, subjectId: subjects[1].id, teacherId: teacher.id, dayOfWeek: 2, startTime: '11:15', endTime: '12:00', roomNumber: '5A', academicYear },
    // Wednesday
    { classId: class5.id, subjectId: subjects[2].id, teacherId: teacher.id, dayOfWeek: 3, startTime: '08:30', endTime: '09:15', roomNumber: 'Lab 1', academicYear },
    { classId: class5.id, subjectId: subjects[3].id, teacherId: teacher.id, dayOfWeek: 3, startTime: '09:15', endTime: '10:00', roomNumber: '5A', academicYear },
    { classId: class5.id, subjectId: subjects[6].id, teacherId: teacher.id, dayOfWeek: 3, startTime: '10:30', endTime: '11:15', roomNumber: 'Sports Ground', academicYear },
    { classId: class5.id, subjectId: subjects[7].id, teacherId: teacher.id, dayOfWeek: 3, startTime: '11:15', endTime: '12:00', roomNumber: 'Art Room', academicYear },
  ];

  for (const slot of timetableData) {
    await prisma.timetableSlot.upsert({
      where: {
        classId_dayOfWeek_startTime_academicYear: {
          classId: slot.classId,
          dayOfWeek: slot.dayOfWeek,
          startTime: slot.startTime,
          academicYear: slot.academicYear
        }
      },
      update: {},
      create: slot
    });
  }

  // ============ CREATE EXAMS AND RESULTS ============
  console.log('Creating exams and results...');

  // Create exam
  let exam = await prisma.exam.findFirst({
    where: { name: 'First Term Examination', classId: class5.id }
  });

  if (!exam) {
    exam = await prisma.exam.create({
      data: {
        name: 'First Term Examination',
        date: new Date('2024-10-15'),
        classId: class5.id,
        type: 'term',
        totalMarks: 100,
        passingMarks: 35,
        academicYear,
        term: 'first-term',
        createdById: teacher.id
      }
    });

    // Add exam subjects
    for (const subject of subjects.slice(0, 5)) {
      await prisma.examSubject.create({
        data: {
          examId: exam.id,
          subjectId: subject.id,
          maxMarks: 100
        }
      }).catch(() => {});
    }

    // Add results for Alice
    const grades = ['A+', 'A', 'A', 'B+', 'A'];
    const scores = [95, 88, 92, 78, 90];

    for (let i = 0; i < 5; i++) {
      await prisma.examResult.create({
        data: {
          examId: exam.id,
          studentId: studentProfile1.id,
          subjectId: subjects[i].id,
          score: scores[i],
          grade: grades[i],
          gradedById: teacher.id,
          gradedAt: new Date(),
          remarks: scores[i] >= 90 ? 'Excellent performance' : 'Good effort'
        }
      }).catch(() => {});
    }
  }

  // Create another exam for Class 6
  let exam2 = await prisma.exam.findFirst({
    where: { name: 'First Term Examination', classId: class6.id }
  });

  if (!exam2) {
    exam2 = await prisma.exam.create({
      data: {
        name: 'First Term Examination',
        date: new Date('2024-10-15'),
        classId: class6.id,
        type: 'term',
        totalMarks: 100,
        passingMarks: 35,
        academicYear,
        term: 'first-term',
        createdById: teacher.id
      }
    });

    // Add results for Bob
    const grades2 = ['A', 'B+', 'A', 'A', 'B+'];
    const scores2 = [88, 82, 90, 85, 80];

    for (let i = 0; i < 5; i++) {
      await prisma.examSubject.create({
        data: { examId: exam2.id, subjectId: subjects[i].id, maxMarks: 100 }
      }).catch(() => {});

      await prisma.examResult.create({
        data: {
          examId: exam2.id,
          studentId: studentProfile2.id,
          subjectId: subjects[i].id,
          score: scores2[i],
          grade: grades2[i],
          gradedById: teacher.id,
          gradedAt: new Date(),
          remarks: 'Good performance'
        }
      }).catch(() => {});
    }
  }

  // ============ CREATE LIBRARY DATA ============
  console.log('Creating library data...');

  const booksData = [
    { title: 'Mathematics Grade 5', author: 'NCERT', category: 'Textbook', isbn: 'ISBN-MATH-5', totalCopies: 50, availableCopies: 45 },
    { title: 'English Grammar', author: 'Wren & Martin', category: 'Reference', isbn: 'ISBN-ENG-001', totalCopies: 30, availableCopies: 28 },
    { title: 'General Science', author: 'NCERT', category: 'Textbook', isbn: 'ISBN-SCI-5', totalCopies: 50, availableCopies: 47 },
    { title: 'Harry Potter and the Philosopher\'s Stone', author: 'J.K. Rowling', category: 'Fiction', isbn: 'ISBN-HP-001', totalCopies: 10, availableCopies: 8 },
    { title: 'The Jungle Book', author: 'Rudyard Kipling', category: 'Fiction', isbn: 'ISBN-JB-001', totalCopies: 15, availableCopies: 12 },
    { title: 'Encyclopedia Britannica - Vol 1', author: 'Encyclopedia Britannica Inc', category: 'Reference', isbn: 'ISBN-EB-001', totalCopies: 5, availableCopies: 4 },
  ];

  for (const book of booksData) {
    await prisma.book.upsert({
      where: { isbn: book.isbn },
      update: {},
      create: book
    });
  }

  // Create a book borrow record
  const book = await prisma.book.findFirst({ where: { isbn: 'ISBN-HP-001' } });
  if (book) {
    const existingBorrow = await prisma.bookBorrow.findFirst({
      where: { bookId: book.id, borrowerId: student1.id, status: 'borrowed' }
    });

    if (!existingBorrow) {
      await prisma.bookBorrow.create({
        data: {
          bookId: book.id,
          borrowerId: student1.id,
          borrowDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          status: 'borrowed',
          issuedById: teacher.id
        }
      });
    }
  }

  console.log('');
  console.log('============================================');
  console.log('Comprehensive database seed completed!');
  console.log('============================================');
  console.log('');
  console.log('Test Accounts:');
  console.log('  Parent: parent@smartschool.demo / password123');
  console.log('  Student 1: alice@smartschool.demo / password123');
  console.log('  Student 2: bob@smartschool.demo / password123');
  console.log('  Teacher: teacher@smartschool.demo / password123');
  console.log('');
  console.log('Parent has 2 children: Alice (Class 5) and Bob (Class 6)');
  console.log('');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
