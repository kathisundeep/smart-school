import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seed...');

  // Create permissions for all modules
  const permissions = [
    // Admissions module
    { name: 'enquiry.create', description: 'Create new enquiries', module: 'admissions', action: 'create', resource: 'enquiry' },
    { name: 'enquiry.read', description: 'View enquiries', module: 'admissions', action: 'read', resource: 'enquiry' },
    { name: 'enquiry.update', description: 'Update enquiries', module: 'admissions', action: 'update', resource: 'enquiry' },
    { name: 'enquiry.delete', description: 'Delete enquiries', module: 'admissions', action: 'delete', resource: 'enquiry' },
    { name: 'application.create', description: 'Create applications', module: 'admissions', action: 'create', resource: 'application' },
    { name: 'application.read', description: 'View applications', module: 'admissions', action: 'read', resource: 'application' },
    { name: 'application.update', description: 'Update applications', module: 'admissions', action: 'update', resource: 'application' },
    { name: 'application.delete', description: 'Delete applications', module: 'admissions', action: 'delete', resource: 'application' },
    { name: 'application.approve', description: 'Approve applications', module: 'admissions', action: 'approve', resource: 'application' },
    
    // Student module
    { name: 'student.create', description: 'Create students', module: 'students', action: 'create', resource: 'student' },
    { name: 'student.read', description: 'View students', module: 'students', action: 'read', resource: 'student' },
    { name: 'student.update', description: 'Update students', module: 'students', action: 'update', resource: 'student' },
    { name: 'student.delete', description: 'Delete students', module: 'students', action: 'delete', resource: 'student' },
    
    // Staff module
    { name: 'staff.create', description: 'Create staff', module: 'staff', action: 'create', resource: 'staff' },
    { name: 'staff.read', description: 'View staff', module: 'staff', action: 'read', resource: 'staff' },
    { name: 'staff.update', description: 'Update staff', module: 'staff', action: 'update', resource: 'staff' },
    { name: 'staff.delete', description: 'Delete staff', module: 'staff', action: 'delete', resource: 'staff' },
    
    // Finance module
    { name: 'fee.create', description: 'Create fees', module: 'finance', action: 'create', resource: 'fee' },
    { name: 'fee.read', description: 'View fees', module: 'finance', action: 'read', resource: 'fee' },
    { name: 'fee.update', description: 'Update fees', module: 'finance', action: 'update', resource: 'fee' },
    { name: 'fee.delete', description: 'Delete fees', module: 'finance', action: 'delete', resource: 'fee' },
    { name: 'fee.view', description: 'View fee details', module: 'finance', action: 'view', resource: 'fee' },
    
    // Attendance module
    { name: 'attendance.create', description: 'Mark attendance', module: 'attendance', action: 'create', resource: 'attendance' },
    { name: 'attendance.read', description: 'View attendance', module: 'attendance', action: 'read', resource: 'attendance' },
    { name: 'attendance.update', description: 'Update attendance', module: 'attendance', action: 'update', resource: 'attendance' },
    { name: 'attendance.view', description: 'View attendance details', module: 'attendance', action: 'view', resource: 'attendance' },
    
    // Leave module
    { name: 'leave.create', description: 'Apply for leave', module: 'leave', action: 'create', resource: 'leave' },
    { name: 'leave.view_all', description: 'View all leave requests', module: 'leave', action: 'view_all', resource: 'leave' },
    { name: 'leave.approve', description: 'Approve/reject leave requests', module: 'leave', action: 'approve', resource: 'leave' },
    
    // Academics module
    { name: 'homework.create', description: 'Create homework', module: 'academics', action: 'create', resource: 'homework' },
    { name: 'homework.read', description: 'View homework', module: 'academics', action: 'read', resource: 'homework' },
    { name: 'homework.update', description: 'Update homework', module: 'academics', action: 'update', resource: 'homework' },
    { name: 'homework.delete', description: 'Delete homework', module: 'academics', action: 'delete', resource: 'homework' },
    
    // Settings module
    { name: 'school.update', description: 'Update school settings', module: 'settings', action: 'update', resource: 'school' },
    { name: 'branding.update', description: 'Update branding', module: 'settings', action: 'update', resource: 'branding' },
    { name: 'role.create', description: 'Create roles', module: 'settings', action: 'create', resource: 'role' },
    { name: 'role.update', description: 'Update roles', module: 'settings', action: 'update', resource: 'role' },
  ];

  for (const permission of permissions) {
    await prisma.permission.upsert({
      where: { name: permission.name },
      update: {},
      create: permission
    });
  }
  console.log(`Created ${permissions.length} permissions`);

  // Create default roles
  const roles = [
    { name: 'SUPER_ADMIN', description: 'Super Administrator with full access' },
    { name: 'ADMIN', description: 'School Administrator' },
    { name: 'PRINCIPAL', description: 'School Principal' },
    { name: 'TEACHER', description: 'Teacher' },
    { name: 'STUDENT', description: 'Student' },
    { name: 'PARENT', description: 'Parent/Guardian' },
    { name: 'ACCOUNTANT', description: 'Accountant/Finance Staff' },
    { name: 'RECEPTIONIST', description: 'Reception/Front Desk' },
    { name: 'LIBRARIAN', description: 'Librarian' },
  ];

  const createdRoles = [];
  for (const role of roles) {
    const createdRole = await prisma.role.upsert({
      where: { name: role.name },
      update: { description: role.description },
      create: role
    });
    createdRoles.push(createdRole);
  }
  console.log(`Created ${roles.length} roles`);

  // Assign permissions to roles
  const rolePermissions = {
    'SUPER_ADMIN': await prisma.permission.findMany(), // All permissions
    'ADMIN': await prisma.permission.findMany({
      where: {
        NOT: { module: 'settings' }
      }
    }),
    'PRINCIPAL': await prisma.permission.findMany({
      where: {
        OR: [
          { action: 'read' },
          { action: 'approve' }
        ]
      }
    }),
    'TEACHER': await prisma.permission.findMany({
      where: {
        AND: [
          { module: { in: ['students', 'academics'] } },
          { action: { in: ['read', 'create', 'update'] } }
        ]
      }
    }),
    'STUDENT': await prisma.permission.findMany({
      where: {
        AND: [
          { module: { in: ['academics'] } },
          { action: 'read' }
        ]
      }
    }),
    'PARENT': await prisma.permission.findMany({
      where: {
        AND: [
          { module: { in: ['students', 'academics', 'finance'] } },
          { action: 'read' }
        ]
      }
    }),
    'ACCOUNTANT': await prisma.permission.findMany({
      where: {
        module: 'finance'
      }
    }),
    'RECEPTIONIST': await prisma.permission.findMany({
      where: {
        AND: [
          { module: 'admissions' },
          { action: { in: ['create', 'read', 'update'] } }
        ]
      }
    }),
    'LIBRARIAN': await prisma.permission.findMany({
      where: {
        AND: [
          { module: 'library' },
          { action: { in: ['create', 'read', 'update'] } }
        ]
      }
    }),
  };

  // Clear existing role permissions
  await prisma.rolePermission.deleteMany({});

  for (const [roleName, permissions] of Object.entries(rolePermissions)) {
    const role = createdRoles.find(r => r.name === roleName);
    if (role && permissions) {
      for (const permission of permissions) {
        await prisma.rolePermission.create({
          data: {
            roleId: role.id,
            permissionId: permission.id
          }
        });
      }
    }
  }
  console.log('Assigned permissions to roles');

  // Create a default school
  const school = await prisma.school.upsert({
    where: { id: 1 },
    update: {
      name: 'Smart School Demo',
      address: '123 Education Street',
      city: 'Demo City',
      state: 'Demo State',
      country: 'India',
      pincode: '123456',
      phone: '+91-9876543210',
      email: 'info@smartschool.demo',
      website: 'https://smartschool.demo',
      language: 'en',
      theme: 'light'
    },
    create: {
      name: 'Smart School Demo',
      address: '123 Education Street',
      city: 'Demo City',
      state: 'Demo State',
      country: 'India',
      pincode: '123456',
      phone: '+91-9876543210',
      email: 'info@smartschool.demo',
      website: 'https://smartschool.demo',
      language: 'en',
      theme: 'light'
    }
  });
  console.log('Created default school');

  // Create default branding
  await prisma.branding.upsert({
    where: { schoolId: school.id },
    update: {},
    create: {
      schoolId: school.id,
      primaryColor: '#1976d2',
      secondaryColor: '#424242',
      fontFamily: 'Roboto'
    }
  });
  console.log('Created default branding');

  // Create classes
  const classes = [
    { name: 'Nursery', section: 'A', schoolId: school.id },
    { name: 'KG', section: 'A', schoolId: school.id },
    { name: 'Class 1', section: 'A', schoolId: school.id },
    { name: 'Class 2', section: 'A', schoolId: school.id },
    { name: 'Class 3', section: 'A', schoolId: school.id },
    { name: 'Class 4', section: 'A', schoolId: school.id },
    { name: 'Class 5', section: 'A', schoolId: school.id },
    { name: 'Class 6', section: 'A', schoolId: school.id },
    { name: 'Class 7', section: 'A', schoolId: school.id },
    { name: 'Class 8', section: 'A', schoolId: school.id },
    { name: 'Class 9', section: 'A', schoolId: school.id },
    { name: 'Class 10', section: 'A', schoolId: school.id },
  ];

  for (const classData of classes) {
    await prisma.class.upsert({
      where: { 
        name_section_schoolId: {
          name: classData.name,
          section: classData.section || '',
          schoolId: classData.schoolId
        }
      },
      update: {},
      create: classData
    });
  }
  console.log(`Created ${classes.length} classes`);

  // Create default users
  const hashedPassword = await bcrypt.hash('password123', 10);

  // Super Admin
  const superAdminRole = createdRoles.find(r => r.name === 'SUPER_ADMIN')!;
  const superAdmin = await prisma.user.upsert({
    where: { email: 'admin@smartschool.demo' },
    update: {},
    create: {
      email: 'admin@smartschool.demo',
      username: 'admin',
      password: hashedPassword,
      name: 'Super Admin',
      phone: '+91-9876543211',
      roleId: superAdminRole.id,
      preferredLanguage: 'en',
      theme: 'light'
    }
  });

  // Principal
  const principalRole = createdRoles.find(r => r.name === 'PRINCIPAL')!;
  const principal = await prisma.user.upsert({
    where: { email: 'principal@smartschool.demo' },
    update: {},
    create: {
      email: 'principal@smartschool.demo',
      username: 'principal',
      password: hashedPassword,
      name: 'Dr. John Principal',
      phone: '+91-9876543212',
      roleId: principalRole.id,
      preferredLanguage: 'en',
      theme: 'light'
    }
  });

  // Create staff profile for principal if not exists
  const principalStaff = await prisma.staffProfile.findUnique({ where: { userId: principal.id } });
  if (!principalStaff) {
    await prisma.staffProfile.create({
      data: {
        userId: principal.id,
        employeeId: 'EMP001',
        designation: 'Principal',
        department: 'Administration',
        dateOfJoining: new Date('2020-01-01'),
        employmentType: 'full-time',
        qualifications: 'PhD in Education',
        experience: '15 years',
        gender: 'male',
        dateOfBirth: new Date('1975-05-15'),
        bloodGroup: 'O+',
        maritalStatus: 'married',
        nationality: 'Indian',
        currentAddress: '123 Principal Street, Demo City',
        emergencyContact: 'Jane Principal',
        emergencyPhone: '+91-9876543213'
      }
    });
  }

  // Teacher
  const teacherRole = createdRoles.find(r => r.name === 'TEACHER')!;
  const teacher = await prisma.user.upsert({
    where: { email: 'teacher@smartschool.demo' },
    update: {},
    create: {
      email: 'teacher@smartschool.demo',
      username: 'teacher',
      password: hashedPassword,
      name: 'Ms. Sarah Teacher',
      phone: '+91-9876543214',
      roleId: teacherRole.id,
      preferredLanguage: 'en',
      theme: 'light'
    }
  });

  // Create teacher profile
  const class5 = await prisma.class.findFirst({ where: { name: 'Class 5' } });
  const teacherProf = await prisma.teacherProfile.findUnique({ where: { userId: teacher.id } });
  if (!teacherProf) {
    await prisma.teacherProfile.create({
      data: {
        userId: teacher.id,
        classId: class5?.id
      }
    });
  }

  // Create staff profile for teacher
  const teacherStaff = await prisma.staffProfile.findUnique({ where: { userId: teacher.id } });
  if (!teacherStaff) {
    await prisma.staffProfile.create({
      data: {
        userId: teacher.id,
        employeeId: 'EMP002',
        designation: 'Senior Teacher',
        department: 'Mathematics',
        dateOfJoining: new Date('2021-06-15'),
        employmentType: 'full-time',
        qualifications: 'M.Sc Mathematics, B.Ed',
        experience: '8 years',
        gender: 'female',
        dateOfBirth: new Date('1990-03-20'),
        bloodGroup: 'A+',
        maritalStatus: 'single',
        nationality: 'Indian',
        currentAddress: '456 Teacher Avenue, Demo City',
        emergencyContact: 'John Teacher',
        emergencyPhone: '+91-9876543215'
      }
    });
  }

  // Receptionist
  const receptionistRole = createdRoles.find(r => r.name === 'RECEPTIONIST')!;
  const receptionist = await prisma.user.upsert({
    where: { email: 'reception@smartschool.demo' },
    update: {},
    create: {
      email: 'reception@smartschool.demo',
      username: 'reception',
      password: hashedPassword,
      name: 'Mr. David Receptionist',
      phone: '+91-9876543216',
      roleId: receptionistRole.id,
      preferredLanguage: 'en',
      theme: 'light'
    }
  });

  // Create staff profile for receptionist
  const receptionStaff = await prisma.staffProfile.findUnique({ where: { userId: receptionist.id } });
  if (!receptionStaff) {
    await prisma.staffProfile.create({
      data: {
        userId: receptionist.id,
        employeeId: 'EMP003',
        designation: 'Front Desk Executive',
        department: 'Administration',
        dateOfJoining: new Date('2022-03-10'),
        employmentType: 'full-time',
        qualifications: 'B.Com',
        experience: '5 years',
        gender: 'male',
        dateOfBirth: new Date('1993-08-25'),
        bloodGroup: 'B+',
        maritalStatus: 'married',
        nationality: 'Indian',
        currentAddress: '789 Reception Road, Demo City',
        emergencyContact: 'Mary Receptionist',
        emergencyPhone: '+91-9876543217'
      }
    });
  }

  // Student and Parent
  const studentRole = createdRoles.find(r => r.name === 'STUDENT')!;
  const parentRole = createdRoles.find(r => r.name === 'PARENT')!;

  const parent = await prisma.user.upsert({
    where: { email: 'parent@smartschool.demo' },
    update: {},
    create: {
      email: 'parent@smartschool.demo',
      username: 'parent',
      password: hashedPassword,
      name: 'Mr. Robert Parent',
      phone: '+91-9876543218',
      roleId: parentRole.id,
      preferredLanguage: 'en',
      theme: 'light'
    }
  });

  const student = await prisma.user.upsert({
    where: { email: 'student@smartschool.demo' },
    update: {},
    create: {
      email: 'student@smartschool.demo',
      username: 'student',
      password: hashedPassword,
      name: 'Alice Student',
      phone: '+91-9876543219',
      roleId: studentRole.id,
      preferredLanguage: 'en',
      theme: 'light'
    }
  });

  const studentProf = await prisma.studentProfile.findUnique({ where: { userId: student.id } });
  if (!studentProf) {
    await prisma.studentProfile.create({
      data: {
        userId: student.id,
        classId: class5!.id
      }
    });
  }

  console.log('Created default users with profiles');

  // Create sample enquiries
  const enquiries = [
    {
      enquiryNumber: 'ENQ2024001',
      studentName: 'Rahul Kumar',
      parentName: 'Mr. Rajesh Kumar',
      email: 'rajesh.kumar@example.com',
      phone: '+91-9876543220',
      grade: 'Class 6',
      academicYear: '2024-25',
      source: 'online',
      status: 'new',
      priority: 'high',
      notes: 'Interested in science stream',
      schoolId: school.id,
      createdById: receptionist.id,
      assignedToId: receptionist.id
    },
    {
      enquiryNumber: 'ENQ2024002',
      studentName: 'Priya Sharma',
      parentName: 'Mrs. Sunita Sharma',
      email: 'sunita.sharma@example.com',
      phone: '+91-9876543221',
      alternatePhone: '+91-9876543222',
      currentSchool: 'ABC Public School',
      grade: 'Class 3',
      academicYear: '2024-25',
      source: 'walk-in',
      status: 'contacted',
      priority: 'medium',
      notes: 'Looking for good sports facilities',
      followUpDate: new Date('2024-01-20'),
      schoolId: school.id,
      createdById: receptionist.id,
      assignedToId: principal.id
    }
  ];

  for (const enquiry of enquiries) {
    const existingEnquiry = await prisma.enquiry.findUnique({ 
      where: { enquiryNumber: enquiry.enquiryNumber } 
    });
    
    if (!existingEnquiry) {
      const createdEnquiry = await prisma.enquiry.create({ data: enquiry });
      
      // Add follow-up for second enquiry
      if (enquiry.enquiryNumber === 'ENQ2024002') {
        await prisma.enquiryFollowUp.create({
          data: {
            enquiryId: createdEnquiry.id,
            notes: 'Parent visited campus and was impressed with facilities',
            nextAction: 'Send fee structure and admission form',
            contactDate: new Date('2024-01-15')
          }
        });
      }
    }
  }

  console.log('Created sample enquiries');

  // Create a sample application
  const enquiry2 = await prisma.enquiry.findFirst({ where: { enquiryNumber: 'ENQ2024002' } });
  if (enquiry2) {
    const existingApp = await prisma.application.findUnique({
      where: { applicationNumber: 'APP2024001' }
    });
    
    if (!existingApp) {
      const application = await prisma.application.create({
        data: {
          applicationNumber: 'APP2024001',
          enquiryId: enquiry2.id,
          firstName: 'Priya',
          lastName: 'Sharma',
          dateOfBirth: new Date('2015-08-15'),
          gender: 'female',
          bloodGroup: 'O+',
          nationality: 'Indian',
          religion: 'Hindu',
          fatherName: 'Mr. Ramesh Sharma',
          fatherOccupation: 'Business',
          fatherPhone: '+91-9876543221',
          fatherEmail: 'ramesh.sharma@example.com',
          motherName: 'Mrs. Sunita Sharma',
          motherOccupation: 'Homemaker',
          motherPhone: '+91-9876543222',
          motherEmail: 'sunita.sharma@example.com',
          currentAddress: '123, Green Park, Demo City - 123456',
          city: 'Demo City',
          state: 'Demo State',
          pincode: '123456',
          previousSchool: 'ABC Public School',
          previousGrade: 'Class 2',
          applyingForGrade: 'Class 3',
          academicYear: '2024-25',
          boardCurriculum: 'CBSE',
          status: 'under-review',
          schoolId: school.id,
          createdById: receptionist.id
        }
      });

      // Add application documents
      await prisma.applicationDocument.createMany({
        data: [
          {
            applicationId: application.id,
            documentType: 'birth-certificate',
            documentUrl: '/documents/birth-cert-priya.pdf'
          },
          {
            applicationId: application.id,
            documentType: 'transfer-certificate',
            documentUrl: '/documents/tc-priya.pdf'
          }
        ]
      });

      // Add application note
      await prisma.applicationNote.create({
        data: {
          applicationId: application.id,
          note: 'All documents verified. Academic records are good.',
          createdById: principal.id
        }
      });
    }
  }

  console.log('Created sample application');

  // Create sample notifications
  await prisma.notification.createMany({
    data: [
      {
        title: 'New Enquiry Assigned',
        message: 'You have been assigned a new enquiry ENQ2024002',
        type: 'info',
        userId: principal.id
      },
      {
        title: 'Application Under Review',
        message: 'Application APP2024001 is pending review',
        type: 'warning',
        userId: principal.id
      }
    ]
  });

  console.log('Created sample notifications');

  console.log('✅ Database seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });