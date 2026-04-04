import { User } from '@/types/config';

// ============ TYPE DEFINITIONS ============
interface ClassInfo {
  id: string;
  name: string;
  grade: string;
  section: string;
  studentCount: number;
}

interface Student {
  id: string;
  name: string;
  rollNumber: string;
  avatar: string;
  parentId: string;
}

interface AttendanceRecord {
  studentId: string;
  studentName: string;
  status: 'present' | 'absent' | 'late';
  remarks?: string;
}

interface AttendanceUpdateLog {
  id: number;
  classId: string;
  date: string;
  updatedBy: string;
  updatedByName: string;
  updatedAt: string;
  changes: {
    studentId: string;
    studentName: string;
    oldStatus: string;
    newStatus: string;
  }[];
  reason?: string;
}

interface ClassTeacherMapping {
  classId: string;
  subject: string;
  teacherId: string;
  teacherName: string;
  isClassTeacher: boolean;
}

interface Assignment {
  id: number;
  title: string;
  description: string;
  subject: string;
  classId: string;
  className: string;
  dueDate: string;
  maxMarks: number;
  type: 'assignment' | 'homework';
  createdBy: string;
  createdAt: string;
  submissionCount: number;
  gradedCount: number;
}

interface Submission {
  id: number;
  assignmentId: number;
  studentId: string;
  studentName: string;
  rollNumber: string;
  submittedAt: string;
  status: 'submitted' | 'late' | 'graded';
  marks?: number;
  feedback?: string;
  gradedBy?: string;
  gradedAt?: string;
}

interface ExamForGrading {
  id: number;
  name: string;
  type: string;
  subject: string;
  classId: string;
  className: string;
  date: string;
  maxMarks: number;
  status: 'pending' | 'in_progress' | 'completed' | 'published';
}

interface StudentMark {
  studentId: string;
  studentName: string;
  rollNumber: string;
  marks: number | null;
  grade: string | null;
  remarks?: string;
}

interface Announcement {
  id: number;
  title: string;
  content: string;
  targetAudience: 'all' | 'parents' | 'students' | 'teachers';
  classFilter?: string[];
  createdBy: string;
  createdByName: string;
  createdAt: string;
  scheduledFor?: string;
  isPublished: boolean;
  attachments?: string[];
}

interface TeacherStats {
  todaysClasses: { classId: string; className: string; subject: string; time: string }[];
  pendingAssignmentsToGrade: number;
  classesWithoutAttendance: string[];
  upcomingExams: number;
  totalStudents: number;
  messagesCount: number;
}

// ============ MOCK DATA ============

// Classes data
const CLASSES: ClassInfo[] = [
  { id: '8-A', name: '8th Grade - Section A', grade: '8', section: 'A', studentCount: 35 },
  { id: '8-B', name: '8th Grade - Section B', grade: '8', section: 'B', studentCount: 33 },
  { id: '9-A', name: '9th Grade - Section A', grade: '9', section: 'A', studentCount: 34 },
  { id: '9-B', name: '9th Grade - Section B', grade: '9', section: 'B', studentCount: 32 },
  { id: '10-A', name: '10th Grade - Section A', grade: '10', section: 'A', studentCount: 35 },
  { id: '10-B', name: '10th Grade - Section B', grade: '10', section: 'B', studentCount: 32 },
  { id: '11-A', name: '11th Grade - Section A', grade: '11', section: 'A', studentCount: 30 },
  { id: '11-B', name: '11th Grade - Section B', grade: '11', section: 'B', studentCount: 28 },
  { id: '12-A', name: '12th Grade - Section A', grade: '12', section: 'A', studentCount: 25 },
];

// Class-Teacher-Subject Mapping
const CLASS_TEACHER_MAPPING: ClassTeacherMapping[] = [
  // Dr. Michael Johnson - Mathematics (teacher-1)
  { classId: '10-A', subject: 'Mathematics', teacherId: 'teacher-1', teacherName: 'Dr. Michael Johnson', isClassTeacher: true },
  { classId: '10-B', subject: 'Mathematics', teacherId: 'teacher-1', teacherName: 'Dr. Michael Johnson', isClassTeacher: false },
  { classId: '11-A', subject: 'Mathematics', teacherId: 'teacher-1', teacherName: 'Dr. Michael Johnson', isClassTeacher: false },

  // Ms. Emily Wilson - English (teacher-2)
  { classId: '11-A', subject: 'English', teacherId: 'teacher-2', teacherName: 'Ms. Emily Wilson', isClassTeacher: true },
  { classId: '11-B', subject: 'English', teacherId: 'teacher-2', teacherName: 'Ms. Emily Wilson', isClassTeacher: false },
  { classId: '12-A', subject: 'English', teacherId: 'teacher-2', teacherName: 'Ms. Emily Wilson', isClassTeacher: false },

  // Mr. Rajesh Kumar - Science (teacher-3)
  { classId: '10-A', subject: 'Science', teacherId: 'teacher-3', teacherName: 'Mr. Rajesh Kumar', isClassTeacher: false },
  { classId: '10-B', subject: 'Science', teacherId: 'teacher-3', teacherName: 'Mr. Rajesh Kumar', isClassTeacher: true },

  // Mrs. Priya Sharma - Social Studies (teacher-4)
  { classId: '10-A', subject: 'Social Studies', teacherId: 'teacher-4', teacherName: 'Mrs. Priya Sharma', isClassTeacher: false },
  { classId: '10-B', subject: 'Social Studies', teacherId: 'teacher-4', teacherName: 'Mrs. Priya Sharma', isClassTeacher: false },

  // Mr. Amit Verma - Hindi (teacher-5)
  { classId: '10-A', subject: 'Hindi', teacherId: 'teacher-5', teacherName: 'Mr. Amit Verma', isClassTeacher: false },
  { classId: '11-A', subject: 'Hindi', teacherId: 'teacher-5', teacherName: 'Mr. Amit Verma', isClassTeacher: false },

  // Ms. Neha Gupta - Computer Science (teacher-6)
  { classId: '10-A', subject: 'Computer Science', teacherId: 'teacher-6', teacherName: 'Ms. Neha Gupta', isClassTeacher: false },
  { classId: '11-A', subject: 'Computer Science', teacherId: 'teacher-6', teacherName: 'Ms. Neha Gupta', isClassTeacher: false },

  // New class mappings for 8-A, 8-B, 9-A, 9-B
  // Dr. Michael Johnson - Mathematics (teacher-1): 8-A, 9-A
  { classId: '8-A', subject: 'Mathematics', teacherId: 'teacher-1', teacherName: 'Dr. Michael Johnson', isClassTeacher: true },
  { classId: '9-A', subject: 'Mathematics', teacherId: 'teacher-1', teacherName: 'Dr. Michael Johnson', isClassTeacher: true },

  // Ms. Emily Wilson - English (teacher-2): 8-B, 9-B
  { classId: '8-B', subject: 'English', teacherId: 'teacher-2', teacherName: 'Ms. Emily Wilson', isClassTeacher: true },
  { classId: '9-B', subject: 'English', teacherId: 'teacher-2', teacherName: 'Ms. Emily Wilson', isClassTeacher: true },

  // Mr. Rajesh Kumar - Science (teacher-3): 8-A, 9-A, 9-B
  { classId: '8-A', subject: 'Science', teacherId: 'teacher-3', teacherName: 'Mr. Rajesh Kumar', isClassTeacher: false },
  { classId: '9-A', subject: 'Science', teacherId: 'teacher-3', teacherName: 'Mr. Rajesh Kumar', isClassTeacher: false },
  { classId: '9-B', subject: 'Science', teacherId: 'teacher-3', teacherName: 'Mr. Rajesh Kumar', isClassTeacher: false },

  // Mrs. Priya Sharma - Social Studies (teacher-4): 8-B, 9-A
  { classId: '8-B', subject: 'Social Studies', teacherId: 'teacher-4', teacherName: 'Mrs. Priya Sharma', isClassTeacher: true },
  { classId: '9-A', subject: 'Social Studies', teacherId: 'teacher-4', teacherName: 'Mrs. Priya Sharma', isClassTeacher: false },

  // Mr. Amit Verma - Hindi (teacher-5): 8-A, 9-B
  { classId: '8-A', subject: 'Hindi', teacherId: 'teacher-5', teacherName: 'Mr. Amit Verma', isClassTeacher: false },
  { classId: '9-B', subject: 'Hindi', teacherId: 'teacher-5', teacherName: 'Mr. Amit Verma', isClassTeacher: false },

  // Ms. Neha Gupta - Computer Science (teacher-6): 9-A, 9-B
  { classId: '9-A', subject: 'Computer Science', teacherId: 'teacher-6', teacherName: 'Ms. Neha Gupta', isClassTeacher: false },
  { classId: '9-B', subject: 'Computer Science', teacherId: 'teacher-6', teacherName: 'Ms. Neha Gupta', isClassTeacher: false },
];

// Generate students for each class
const generateStudentsForClass = (classId: string): Student[] => {
  const classInfo = CLASSES.find(c => c.id === classId);
  if (!classInfo) return [];

  const firstNames = ['Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Ayaan', 'Krishna', 'Ishaan',
    'Ananya', 'Aadhya', 'Diya', 'Priya', 'Saanvi', 'Anika', 'Myra', 'Ira', 'Kavya', 'Riya',
    'Rohan', 'Kabir', 'Arnav', 'Dhruv', 'Yash', 'Anirudh', 'Advait', 'Parth', 'Dev', 'Krish',
    'Avni', 'Navya', 'Kiara', 'Tara', 'Zara'];
  const lastNames = ['Sharma', 'Verma', 'Gupta', 'Singh', 'Kumar', 'Patel', 'Reddy', 'Nair', 'Iyer', 'Menon',
    'Joshi', 'Rao', 'Kapoor', 'Malhotra', 'Bhatia'];

  const students: Student[] = [];
  for (let i = 1; i <= classInfo.studentCount; i++) {
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
    students.push({
      id: `${classId}-student-${i}`,
      name: `${firstName} ${lastName}`,
      rollNumber: String(i).padStart(2, '0'),
      avatar: `https://ui-avatars.com/api/?name=${firstName}+${lastName}&background=${Math.floor(Math.random()*16777215).toString(16)}&color=ffffff`,
      parentId: `${classId}-parent-${i}`,
    });
  }
  return students.sort((a, b) => parseInt(a.rollNumber) - parseInt(b.rollNumber));
};

// Cache for students
const STUDENTS_CACHE: Record<string, Student[]> = {};
const getStudentsForClass = (classId: string): Student[] => {
  if (!STUDENTS_CACHE[classId]) {
    STUDENTS_CACHE[classId] = generateStudentsForClass(classId);
  }
  return STUDENTS_CACHE[classId];
};

// Helper: resolve numeric user IDs to teacher-N format
const NUMERIC_TO_TEACHER_ID: Record<string, string> = {
  '3': 'teacher-1',   // Avinash (principal but might need teacher access)
  '5': 'teacher-1',   // Divya (teacher)
  '6': 'teacher-2',   // Gowthami (teacher)
  '7': 'teacher-3',   // fallback
};
const resolveTeacherId = (id: string | number): string => {
  const sid = String(id);
  return NUMERIC_TO_TEACHER_ID[sid] || sid;
};

// Attendance storage (in-memory for demo)
const ATTENDANCE_STORAGE: Record<string, { records: AttendanceRecord[]; lastUpdated: { by: string; byName: string; at: string } }> = {};
const ATTENDANCE_HISTORY: AttendanceUpdateLog[] = [];

// Teacher Assignments storage
const TEACHER_ASSIGNMENTS: Assignment[] = [
  {
    id: 1,
    title: 'Quadratic Equations Practice',
    description: 'Solve exercises 5.1 to 5.3 from the textbook. Show all working steps.',
    subject: 'Mathematics',
    classId: '10-A',
    className: '10th Grade - Section A',
    dueDate: new Date(Date.now() + 3 * 86400000).toISOString(),
    maxMarks: 20,
    type: 'assignment',
    createdBy: 'teacher-1',
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    submissionCount: 28,
    gradedCount: 15,
  },
  {
    id: 2,
    title: 'Trigonometry Homework',
    description: 'Complete the worksheet on trigonometric identities.',
    subject: 'Mathematics',
    classId: '10-B',
    className: '10th Grade - Section B',
    dueDate: new Date(Date.now() + 1 * 86400000).toISOString(),
    maxMarks: 10,
    type: 'homework',
    createdBy: 'teacher-1',
    createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
    submissionCount: 20,
    gradedCount: 5,
  },
  {
    id: 3,
    title: 'Essay Writing - Environmental Conservation',
    description: 'Write a 500-word essay on environmental conservation. Include introduction, body paragraphs, and conclusion.',
    subject: 'English',
    classId: '11-A',
    className: '11th Grade - Section A',
    dueDate: new Date(Date.now() + 5 * 86400000).toISOString(),
    maxMarks: 25,
    type: 'assignment',
    createdBy: 'teacher-2',
    createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
    submissionCount: 18,
    gradedCount: 0,
  },
];

// Submissions storage
const SUBMISSIONS: Submission[] = [];

// Initialize some submissions
const initializeSubmissions = () => {
  TEACHER_ASSIGNMENTS.forEach(assignment => {
    const students = getStudentsForClass(assignment.classId);
    students.slice(0, assignment.submissionCount).forEach((student, idx) => {
      const isGraded = idx < assignment.gradedCount;
      SUBMISSIONS.push({
        id: SUBMISSIONS.length + 1,
        assignmentId: assignment.id,
        studentId: student.id,
        studentName: student.name,
        rollNumber: student.rollNumber,
        submittedAt: new Date(Date.now() - Math.random() * 5 * 86400000).toISOString(),
        status: isGraded ? 'graded' : (Math.random() > 0.9 ? 'late' : 'submitted'),
        marks: isGraded ? Math.floor(Math.random() * (assignment.maxMarks * 0.4) + assignment.maxMarks * 0.6) : undefined,
        feedback: isGraded ? 'Good work!' : undefined,
        gradedBy: isGraded ? assignment.createdBy : undefined,
        gradedAt: isGraded ? new Date(Date.now() - Math.random() * 2 * 86400000).toISOString() : undefined,
      });
    });
  });
};
initializeSubmissions();

// Exams for grading
const EXAMS_FOR_GRADING: ExamForGrading[] = [
  { id: 1, name: 'Unit Test 1 - Mathematics', type: 'Unit Test', subject: 'Mathematics', classId: '10-A', className: '10th Grade - Section A', date: '2025-01-15', maxMarks: 25, status: 'in_progress' },
  { id: 2, name: 'Unit Test 1 - Mathematics', type: 'Unit Test', subject: 'Mathematics', classId: '10-B', className: '10th Grade - Section B', date: '2025-01-15', maxMarks: 25, status: 'pending' },
  { id: 3, name: 'Quarterly Exam - Mathematics', type: 'Quarterly', subject: 'Mathematics', classId: '11-A', className: '11th Grade - Section A', date: '2025-01-20', maxMarks: 100, status: 'pending' },
  { id: 4, name: 'Unit Test 1 - English', type: 'Unit Test', subject: 'English', classId: '11-A', className: '11th Grade - Section A', date: '2025-01-16', maxMarks: 25, status: 'completed' },
  { id: 5, name: 'Unit Test 1 - English', type: 'Unit Test', subject: 'English', classId: '11-B', className: '11th Grade - Section B', date: '2025-01-16', maxMarks: 25, status: 'pending' },
];

// Exam marks storage
const EXAM_MARKS: Record<string, StudentMark[]> = {};

// Announcements storage
const ANNOUNCEMENTS: Announcement[] = [
  {
    id: 1,
    title: 'Parent-Teacher Meeting Schedule',
    content: 'The quarterly PTM will be held on Saturday, February 1st from 9 AM to 1 PM. All parents are requested to attend and meet with their ward\'s teachers.',
    targetAudience: 'parents',
    createdBy: 'principal-1',
    createdByName: 'Dr. David Brown',
    createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
    isPublished: true,
  },
  {
    id: 2,
    title: 'Mathematics Extra Classes',
    content: 'Extra classes for mathematics will be conducted every Saturday from 10 AM to 12 PM for students who need additional help.',
    targetAudience: 'students',
    classFilter: ['10-A', '10-B'],
    createdBy: 'teacher-1',
    createdByName: 'Dr. Michael Johnson',
    createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
    isPublished: true,
  },
  {
    id: 3,
    title: 'Annual Day Preparations',
    content: 'Annual Day celebrations will be held on March 15th. Students interested in participating in cultural programs should register with their class teachers by February 10th.',
    targetAudience: 'all',
    createdBy: 'admin-1',
    createdByName: 'Lisa Anderson',
    createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
    isPublished: true,
  },
];

// Mock user database
const MOCK_USERS: Record<string, { password: string; user: User }> = {
  // Super Admin
  'superadmin@smartschool.com': {
    password: 'superadmin123',
    user: {
      id: 'super-admin-1',
      email: 'superadmin@smartschool.com',
      name: 'Super Administrator',
      role: 'super_admin',
      schoolCode: 'default',
      avatar: 'https://ui-avatars.com/api/?name=Super+Admin&background=6366f1&color=ffffff',
      isActive: true,
      lastLogin: new Date().toISOString(),
    }
  },
  // Velocity High School Users
  'john.doe@velocityhigh.edu': {
    password: 'student123',
    user: {
      id: 'student-1',
      email: 'john.doe@velocityhigh.edu',
      name: 'John Doe',
      role: 'student',
      schoolCode: 'velocity-high-school',
      avatar: 'https://ui-avatars.com/api/?name=John+Doe&background=059669&color=ffffff',
      isActive: true,
      lastLogin: new Date().toISOString(),
      grade: '10',
      section: 'A',
    }
  },
  'sarah.smith@velocityhigh.edu': {
    password: 'student123',
    user: {
      id: 'student-2',
      email: 'sarah.smith@velocityhigh.edu',
      name: 'Sarah Smith',
      role: 'student',
      schoolCode: 'velocity-high-school',
      avatar: 'https://ui-avatars.com/api/?name=Sarah+Smith&background=dc2626&color=ffffff',
      isActive: true,
      lastLogin: new Date().toISOString(),
      grade: '12',
      section: 'B',
    }
  },
  'parent.doe@gmail.com': {
    password: 'parent123',
    user: {
      id: 'parent-1',
      email: 'parent.doe@gmail.com',
      name: 'Robert Doe',
      role: 'parent',
      schoolCode: 'velocity-high-school',
      avatar: 'https://ui-avatars.com/api/?name=Robert+Doe&background=7c3aed&color=ffffff',
      isActive: true,
      lastLogin: new Date().toISOString(),
      children: ['student-1'],
    }
  },
  'parent.smith@gmail.com': {
    password: 'parent123',
    user: {
      id: 'parent-2',
      email: 'parent.smith@gmail.com',
      name: 'Jennifer Smith',
      role: 'parent',
      schoolCode: 'velocity-high-school',
      avatar: 'https://ui-avatars.com/api/?name=Jennifer+Smith&background=ea580c&color=ffffff',
      isActive: true,
      lastLogin: new Date().toISOString(),
      children: ['student-2'],
    }
  },
  'math.teacher@velocityhigh.edu': {
    password: 'teacher123',
    user: {
      id: 'teacher-1',
      email: 'math.teacher@velocityhigh.edu',
      name: 'Dr. Michael Johnson',
      role: 'teacher',
      schoolCode: 'velocity-high-school',
      avatar: 'https://ui-avatars.com/api/?name=Michael+Johnson&background=0891b2&color=ffffff',
      isActive: true,
      lastLogin: new Date().toISOString(),
      subject: 'Mathematics',
      classes: ['10-A', '10-B', '11-A'],
    }
  },
  'english.teacher@velocityhigh.edu': {
    password: 'teacher123',
    user: {
      id: 'teacher-2',
      email: 'english.teacher@velocityhigh.edu',
      name: 'Ms. Emily Wilson',
      role: 'teacher',
      schoolCode: 'velocity-high-school',
      avatar: 'https://ui-avatars.com/api/?name=Emily+Wilson&background=be185d&color=ffffff',
      isActive: true,
      lastLogin: new Date().toISOString(),
      subject: 'English Literature',
      classes: ['11-A', '11-B', '12-A'],
    }
  },
  'principal@velocityhigh.edu': {
    password: 'management123',
    user: {
      id: 'principal-1',
      email: 'principal@velocityhigh.edu',
      name: 'Dr. David Brown',
      role: 'management',
      schoolCode: 'velocity-high-school',
      avatar: 'https://ui-avatars.com/api/?name=David+Brown&background=1f2937&color=ffffff',
      isActive: true,
      lastLogin: new Date().toISOString(),
      position: 'Principal',
    }
  },
  'admin@velocityhigh.edu': {
    password: 'management123',
    user: {
      id: 'admin-1',
      email: 'admin@velocityhigh.edu',
      name: 'Lisa Anderson',
      role: 'management',
      schoolCode: 'velocity-high-school',
      avatar: 'https://ui-avatars.com/api/?name=Lisa+Anderson&background=4338ca&color=ffffff',
      isActive: true,
      lastLogin: new Date().toISOString(),
      position: 'Administrator',
    }
  },
  // Default School Users
  'demo.student@defaultschool.edu': {
    password: 'demo123',
    user: {
      id: 'demo-student-1',
      email: 'demo.student@defaultschool.edu',
      name: 'Demo Student',
      role: 'student',
      schoolCode: 'default',
      avatar: 'https://ui-avatars.com/api/?name=Demo+Student&background=059669&color=ffffff',
      isActive: true,
      lastLogin: new Date().toISOString(),
    }
  },
  'demo.parent@gmail.com': {
    password: 'demo123',
    user: {
      id: 'demo-parent-1',
      email: 'demo.parent@gmail.com',
      name: 'Demo Parent',
      role: 'parent',
      schoolCode: 'default',
      avatar: 'https://ui-avatars.com/api/?name=Demo+Parent&background=7c3aed&color=ffffff',
      isActive: true,
      lastLogin: new Date().toISOString(),
    }
  },
  'demo.teacher@defaultschool.edu': {
    password: 'demo123',
    user: {
      id: 'demo-teacher-1',
      email: 'demo.teacher@defaultschool.edu',
      name: 'Demo Teacher',
      role: 'teacher',
      schoolCode: 'default',
      avatar: 'https://ui-avatars.com/api/?name=Demo+Teacher&background=0891b2&color=ffffff',
      isActive: true,
      lastLogin: new Date().toISOString(),
    }
  },
  'demo.admin@defaultschool.edu': {
    password: 'demo123',
    user: {
      id: 'demo-admin-1',
      email: 'demo.admin@defaultschool.edu',
      name: 'Demo Admin',
      role: 'management',
      schoolCode: 'default',
      avatar: 'https://ui-avatars.com/api/?name=Demo+Admin&background=4338ca&color=ffffff',
      isActive: true,
      lastLogin: new Date().toISOString(),
    }
  },
  // Quick test account
  'test': {
    password: '123',
    user: {
      id: 'test-user-1',
      email: 'test@demo.com',
      name: 'Test User',
      role: 'student',
      schoolCode: 'default',
      avatar: 'https://ui-avatars.com/api/?name=Test+User&background=6b7280&color=ffffff',
      isActive: true,
      lastLogin: new Date().toISOString(),
    }
  },
};

// Helper function to simulate API delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Generate JWT-like token (for demo purposes)
function generateToken(userId: string): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(JSON.stringify({ 
    sub: userId, 
    iat: Date.now(), 
    exp: Date.now() + (24 * 60 * 60 * 1000) // 24 hours
  }));
  const signature = btoa(`${userId}-${Date.now()}`);
  return `${header}.${payload}.${signature}`;
}

// Student details lookup for parents
const STUDENT_DETAILS: Record<string, any> = {
  'student-1': {
    id: 'student-1',
    name: 'John Doe',
    studentId: 'VHS2024001',
    rollNumber: '15',
    grade: '10th Grade',
    section: 'A',
    profilePicture: 'https://ui-avatars.com/api/?name=John+Doe&background=059669&color=ffffff',
    admissionNumber: 'ADM001',
    dateOfBirth: '2008-05-15',
    bloodGroup: 'O+',
    parentId: 'parent-1'
  },
  'student-2': {
    id: 'student-2',
    name: 'Sarah Smith',
    studentId: 'VHS2024002',
    rollNumber: '22',
    grade: '12th Grade',
    section: 'B',
    profilePicture: 'https://ui-avatars.com/api/?name=Sarah+Smith&background=dc2626&color=ffffff',
    admissionNumber: 'ADM002',
    dateOfBirth: '2006-08-20',
    bloodGroup: 'A+',
    parentId: 'parent-2'
  }
};

export class MockApiService {
  /**
   * Mock login endpoint
   */
  static async login(email: string, password: string, schoolCode?: string) {
    await delay(800); // Simulate network delay
    
    console.log('Login attempt:', { email, password, schoolCode });
    console.log('Available users:', Object.keys(MOCK_USERS));
    
    const userRecord = MOCK_USERS[email.toLowerCase()];
    
    if (!userRecord) {
      throw new Error(`User not found: ${email}`);
    }
    
    if (userRecord.password !== password) {
      throw new Error('Invalid password');
    }
    
    // If schoolCode is provided, validate it matches
    if (schoolCode && userRecord.user.schoolCode !== schoolCode) {
      throw new Error('User not found in this school');
    }
    
    const token = generateToken(String(userRecord.user.id));
    const refreshToken = generateToken(`refresh-${userRecord.user.id}`);
    
    // Update last login
    userRecord.user.lastLogin = new Date().toISOString();
    
    return {
      user: userRecord.user,
      token,
      refreshToken,
    };
  }
  
  /**
   * Mock biometric login endpoint
   */
  static async biometricLogin(email: string, biometricToken: string) {
    await delay(500);
    
    const userRecord = MOCK_USERS[email.toLowerCase()];
    
    if (!userRecord) {
      throw new Error('User not found');
    }
    
    // Validate biometric token (in real app, this would be more complex)
    if (!biometricToken.includes(String(userRecord.user.id))) {
      throw new Error('Invalid biometric credentials');
    }
    
    const token = generateToken(String(userRecord.user.id));
    const refreshToken = generateToken(`refresh-${userRecord.user.id}`);
    
    userRecord.user.lastLogin = new Date().toISOString();
    
    return {
      user: userRecord.user,
      token,
      refreshToken,
    };
  }
  
  /**
   * Mock setup biometric endpoint
   */
  static async setupBiometric(email: string, password: string) {
    await delay(600);
    
    const userRecord = MOCK_USERS[email.toLowerCase()];
    
    if (!userRecord || userRecord.password !== password) {
      throw new Error('Invalid credentials');
    }
    
    const biometricToken = generateToken(`biometric-${userRecord.user.id}`);
    
    return {
      biometricToken,
    };
  }
  
  /**
   * Mock get current user endpoint
   */
  static async getCurrentUser(token: string) {
    await delay(300);
    
    if (!token) {
      throw new Error('No token provided');
    }
    
    try {
      // Decode token to get user ID (simplified)
      const [, payload] = token.split('.');
      const decoded = JSON.parse(atob(payload));
      const userId = decoded.sub;
      
      // Find user by ID
      const userRecord = Object.values(MOCK_USERS).find(
        record => record.user.id === userId
      );
      
      if (!userRecord) {
        throw new Error('User not found');
      }
      
      return userRecord.user;
    } catch {
      throw new Error('Invalid token');
    }
  }
  
  /**
   * Mock refresh token endpoint
   */
  static async refreshToken(refreshToken: string) {
    await delay(400);
    
    try {
      const [, payload] = refreshToken.split('.');
      const decoded = JSON.parse(atob(payload));
      const userId = decoded.sub.replace('refresh-', '');
      
      const userRecord = Object.values(MOCK_USERS).find(
        record => record.user.id === userId
      );
      
      if (!userRecord) {
        throw new Error('Invalid refresh token');
      }
      
      const newToken = generateToken(userId);
      const newRefreshToken = generateToken(`refresh-${userId}`);
      
      return {
        token: newToken,
        refreshToken: newRefreshToken,
      };
    } catch {
      throw new Error('Invalid refresh token');
    }
  }
  
  /**
   * Mock logout endpoint
   */
  static async logout() {
    await delay(200);
    return { success: true };
  }

  /**
   * Get student details for parent
   */
  static async getStudentDetails(studentIds: string[]) {
    await delay(300);

    return studentIds.map(id => STUDENT_DETAILS[id]).filter(Boolean);
  }

  // ============ ATTENDANCE ============
  static async getAttendanceRecords(studentId: string, month?: number) {
    await delay(400);

    const records = [];
    const today = new Date();
    const targetMonth = month !== undefined ? month : today.getMonth();

    // Generate attendance for the month
    const startDate = new Date(today.getFullYear(), targetMonth, 1);
    const endDate = new Date(today.getFullYear(), targetMonth + 1, 0);

    for (let d = new Date(startDate); d <= endDate && d <= today; d.setDate(d.getDate() + 1)) {
      // Skip weekends
      if (d.getDay() === 0 || d.getDay() === 6) continue;

      const rand = Math.random();
      let status = 'present';
      let remarks = null;

      if (rand > 0.92) {
        status = 'late';
        remarks = 'Late arrival - traffic';
      } else if (rand > 0.82) {
        status = 'absent';
        remarks = 'Medical leave';
      }

      records.push({
        id: records.length + 1,
        date: new Date(d).toISOString().split('T')[0],
        status,
        timeIn: status !== 'absent' ? '08:30' : null,
        remarks,
      });
    }

    const present = records.filter(r => r.status === 'present').length;
    const absent = records.filter(r => r.status === 'absent').length;
    const late = records.filter(r => r.status === 'late').length;

    return {
      records,
      summary: {
        totalDays: records.length,
        present,
        absent,
        late,
        percentage: records.length > 0 ? Math.round((present / records.length) * 100) : 0,
      }
    };
  }

  // ============ FEES ============
  static async getStudentFees(studentId: string) {
    await delay(400);

    const feeItems = [
      { id: 1, category: 'Tuition Fee', amount: 5000, dueDate: '2025-02-10', status: 'paid', paidAmount: 5000, paidDate: '2025-01-15' },
      { id: 2, category: 'Annual Fee', amount: 15000, dueDate: '2025-04-01', status: 'paid', paidAmount: 15000, paidDate: '2024-04-05' },
      { id: 3, category: 'Transport Fee', amount: 2000, dueDate: '2025-02-10', status: 'pending', paidAmount: 0, paidDate: null },
      { id: 4, category: 'Lab Fee', amount: 1500, dueDate: '2025-02-10', status: 'pending', paidAmount: 0, paidDate: null },
      { id: 5, category: 'Library Fee', amount: 500, dueDate: '2025-02-10', status: 'paid', paidAmount: 500, paidDate: '2025-01-15' },
      { id: 6, category: 'Sports Fee', amount: 1000, dueDate: '2025-02-10', status: 'pending', paidAmount: 0, paidDate: null },
    ];

    const totalFees = feeItems.reduce((sum, f) => sum + f.amount, 0);
    const totalPaid = feeItems.filter(f => f.status === 'paid').reduce((sum, f) => sum + f.amount, 0);

    return {
      feeItems,
      summary: {
        totalFees,
        totalPaid,
        totalPending: totalFees - totalPaid,
      }
    };
  }

  // ============ HOMEWORK ============
  static async getHomework(classId?: string) {
    await delay(300);

    return [
      { id: 1, title: 'Mathematics - Chapter 5 Exercise', subject: 'Mathematics', details: 'Complete exercise 5.1 and 5.2 from the textbook. Show all working steps.', dueDate: new Date(Date.now() + 2 * 86400000).toISOString(), status: 'graded', grade: 'A', feedback: 'Excellent work!' },
      { id: 2, title: 'English Essay Writing', subject: 'English', details: 'Write a 500-word essay on "My Favorite Festival". Include introduction, body, and conclusion.', dueDate: new Date(Date.now() + 3 * 86400000).toISOString(), status: 'submitted', grade: 'B+', feedback: 'Good effort, work on vocabulary.' },
      { id: 3, title: 'Science Project - Solar System', subject: 'Science', details: 'Create a model of the solar system using thermocol balls. Label all planets.', dueDate: new Date(Date.now() + 7 * 86400000).toISOString(), status: 'pending', grade: null, feedback: null },
      { id: 4, title: 'Hindi - Poem Memorization', subject: 'Hindi', details: 'Learn and recite the poem "Veer Tum Badhe Chalo" from page 45.', dueDate: new Date(Date.now() + 1 * 86400000).toISOString(), status: 'pending', grade: null, feedback: null },
      { id: 5, title: 'Social Studies - Map Work', subject: 'Social Studies', details: 'Mark all states of India and their capitals on the outline map.', dueDate: new Date(Date.now() + 5 * 86400000).toISOString(), status: 'submitted', grade: null, feedback: null },
    ];
  }

  // ============ EVENTS ============
  static async getEvents() {
    await delay(300);

    return [
      { id: 1, title: 'Annual Sports Day', description: 'Annual sports competition with various track and field events. Parents are welcome to attend.', type: 'extracurricular', startDate: new Date(Date.now() + 15 * 86400000).toISOString(), endDate: new Date(Date.now() + 15 * 86400000 + 6 * 3600000).toISOString(), location: 'School Ground', isAllDay: false },
      { id: 2, title: 'Parent-Teacher Meeting', description: 'Quarterly parent-teacher meeting to discuss student progress and address concerns.', type: 'meeting', startDate: new Date(Date.now() + 7 * 86400000).toISOString(), endDate: new Date(Date.now() + 7 * 86400000 + 3 * 3600000).toISOString(), location: 'School Auditorium', isAllDay: false },
      { id: 3, title: 'Science Exhibition', description: 'Students showcase their science projects. Best projects will be awarded.', type: 'academic', startDate: new Date(Date.now() + 20 * 86400000).toISOString(), endDate: new Date(Date.now() + 20 * 86400000 + 5 * 3600000).toISOString(), location: 'Science Lab Building', isAllDay: false },
      { id: 4, title: 'Republic Day Celebration', description: 'Flag hoisting ceremony followed by cultural programs.', type: 'holiday', startDate: '2025-01-26T08:00:00.000Z', endDate: '2025-01-26T12:00:00.000Z', location: 'School Ground', isAllDay: false },
      { id: 5, title: 'Mid-Term Examinations', description: 'Mid-term examinations for all classes. Please ensure students are well prepared.', type: 'academic', startDate: new Date(Date.now() + 30 * 86400000).toISOString(), endDate: new Date(Date.now() + 40 * 86400000).toISOString(), location: 'Examination Hall', isAllDay: true },
    ];
  }

  // ============ NOTIFICATIONS ============
  static async getNotifications(userId?: string) {
    await delay(300);

    return [
      { id: 1, title: 'Fee Payment Reminder', message: 'Tuition fee for February 2025 is due on 10th. Please make the payment to avoid late fees.', type: 'warning', isRead: false, createdAt: new Date(Date.now() - 1 * 86400000).toISOString() },
      { id: 2, title: 'PTM Schedule', message: 'Parent-Teacher Meeting is scheduled for next Saturday. Your time slot: 10:00 AM - 10:30 AM', type: 'info', isRead: false, createdAt: new Date(Date.now() - 2 * 86400000).toISOString() },
      { id: 3, title: 'Homework Submission', message: 'John has submitted Mathematics homework. Grade: A. Teacher feedback: Excellent work!', type: 'success', isRead: true, createdAt: new Date(Date.now() - 3 * 86400000).toISOString() },
      { id: 4, title: 'Sports Day Registration', message: 'Last date to register for Annual Sports Day is approaching. Please register your children.', type: 'info', isRead: false, createdAt: new Date(Date.now() - 4 * 86400000).toISOString() },
      { id: 5, title: 'Attendance Alert', message: 'John was marked absent on 20th January. Please inform the school if this was planned leave.', type: 'warning', isRead: true, createdAt: new Date(Date.now() - 5 * 86400000).toISOString() },
      { id: 6, title: 'New Circular', message: 'New school circular regarding uniform guidelines has been published. Please check.', type: 'info', isRead: true, createdAt: new Date(Date.now() - 6 * 86400000).toISOString() },
      { id: 7, title: 'Exam Schedule Published', message: 'Mid-term examination schedule has been published. Please check the timetable.', type: 'info', isRead: false, createdAt: new Date(Date.now() - 7 * 86400000).toISOString() },
    ];
  }

  // ============ TRANSPORT ============
  static async getTransportInfo(studentId: string) {
    await delay(300);

    return {
      routeName: 'Route A - North Zone',
      routeDescription: 'Covers North side residential areas',
      vehicleNumber: 'DL-01-AB-1234',
      vehicleType: 'Bus',
      driverName: 'Ramesh Kumar',
      driverPhone: '+91-9876500001',
      pickupTime: '07:45 AM',
      dropTime: '03:30 PM',
      stopName: 'Model Town',
      stopLandmark: 'Near Model Town Market',
      stops: [
        { name: 'Green Park', time: '07:30 AM', sequence: 1 },
        { name: 'Model Town', time: '07:45 AM', sequence: 2, isPickup: true },
        { name: 'Civil Lines', time: '08:00 AM', sequence: 3 },
        { name: 'University Area', time: '08:15 AM', sequence: 4 },
        { name: 'Smart School', time: '08:30 AM', sequence: 5 },
      ],
    };
  }

  // ============ TIMETABLE ============
  static async getTimetable(classId?: string) {
    await delay(300);

    const subjects = ['Mathematics', 'English', 'Science', 'Social Studies', 'Hindi', 'Computer Science', 'Physical Education', 'Art'];
    const timetable = [];
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const periods = [
      { startTime: '08:30', endTime: '09:15' },
      { startTime: '09:15', endTime: '10:00' },
      { startTime: '10:30', endTime: '11:15' },
      { startTime: '11:15', endTime: '12:00' },
      { startTime: '12:45', endTime: '13:30' },
      { startTime: '13:30', endTime: '14:15' },
    ];

    for (let day = 0; day < days.length; day++) {
      for (let period = 0; period < periods.length; period++) {
        const subjectIndex = (day + period) % subjects.length;
        timetable.push({
          id: day * 6 + period + 1,
          day: days[day],
          dayOfWeek: day + 1,
          ...periods[period],
          subject: subjects[subjectIndex],
          teacher: 'Ms. Sarah Teacher',
          room: '5A',
        });
      }
    }

    return timetable;
  }

  // ============ EXAM RESULTS ============
  static async getExamResults(studentId: string) {
    await delay(400);

    const subjects = ['Mathematics', 'English', 'Science', 'Social Studies', 'Hindi', 'Computer Science'];

    // Helper to generate realistic scores based on exam type and subject
    const generateScore = (examType: string, subject: string): { score: number; maxScore: number; grade: string } => {
      let baseScore = 70;
      let maxScore = 100;

      // Adjust base score by exam type
      switch (examType) {
        case 'Unit Test':
          maxScore = 25;
          baseScore = 18;
          break;
        case 'Class Test':
          maxScore = 20;
          baseScore = 14;
          break;
        case 'Mock Test':
          maxScore = 100;
          baseScore = 65;
          break;
        default:
          maxScore = 100;
          baseScore = 72;
      }

      // Add some variance based on subject
      const subjectBonus = subject === 'Mathematics' ? 5 : subject === 'English' ? 3 : 0;
      const variance = Math.floor(Math.random() * 20) - 5; // -5 to +15

      let score = Math.min(maxScore, Math.max(Math.floor(maxScore * 0.3), baseScore + subjectBonus + variance));
      const percentage = (score / maxScore) * 100;

      let grade = 'F';
      if (percentage >= 90) grade = 'A+';
      else if (percentage >= 80) grade = 'A';
      else if (percentage >= 70) grade = 'B+';
      else if (percentage >= 60) grade = 'B';
      else if (percentage >= 50) grade = 'C';
      else if (percentage >= 40) grade = 'D';

      return { score, maxScore, grade };
    };

    const getRemarks = (grade: string): string => {
      switch (grade) {
        case 'A+': return 'Outstanding performance! Keep it up.';
        case 'A': return 'Excellent work. Very well done.';
        case 'B+': return 'Good performance. Can do even better.';
        case 'B': return 'Satisfactory. More practice needed.';
        case 'C': return 'Average performance. Needs improvement.';
        case 'D': return 'Below average. Extra attention required.';
        default: return 'Needs significant improvement.';
      }
    };

    // Define all exams for the academic year
    const examSchedule = [
      { name: 'Unit Test 1', type: 'Unit Test', date: '2024-05-15', term: 'Term 1' },
      { name: 'Unit Test 2', type: 'Unit Test', date: '2024-06-20', term: 'Term 1' },
      { name: 'Quarterly Examination', type: 'Quarterly', date: '2024-07-25', term: 'Term 1' },
      { name: 'Unit Test 3', type: 'Unit Test', date: '2024-08-18', term: 'Term 2' },
      { name: 'Class Test - August', type: 'Class Test', date: '2024-08-28', term: 'Term 2' },
      { name: 'Half Yearly Examination', type: 'Half Yearly', date: '2024-09-20', term: 'Term 2' },
      { name: 'Unit Test 4', type: 'Unit Test', date: '2024-10-15', term: 'Term 3' },
      { name: 'Mock Test 1', type: 'Mock Test', date: '2024-11-10', term: 'Term 3' },
      { name: 'Pre-Final Examination', type: 'Pre-Final', date: '2024-12-05', term: 'Term 3' },
      { name: 'Unit Test 5', type: 'Unit Test', date: '2025-01-10', term: 'Term 4' },
      { name: 'Mock Test 2', type: 'Mock Test', date: '2025-02-01', term: 'Term 4' },
      { name: 'Final Examination', type: 'Final', date: '2025-03-15', term: 'Term 4' },
    ];

    const results: any[] = [];
    let id = 1;

    // Filter exams that have already occurred (before today)
    const today = new Date();
    const completedExams = examSchedule.filter(exam => new Date(exam.date) < today);

    completedExams.forEach(exam => {
      subjects.forEach(subject => {
        const { score, maxScore, grade } = generateScore(exam.type, subject);
        results.push({
          id: id++,
          examName: exam.name,
          examType: exam.type,
          examDate: exam.date,
          term: exam.term,
          subject,
          score,
          maxScore,
          grade,
          remarks: getRemarks(grade),
        });
      });
    });

    return results;
  }

  // ============ EXAM TIMETABLE ============
  static async getExamTimetable() {
    await delay(300);

    return [
      { id: 1, date: '2025-02-10', subject: 'Mathematics', startTime: '09:00', endTime: '12:00', venue: 'Examination Hall A', type: 'Final' },
      { id: 2, date: '2025-02-12', subject: 'English', startTime: '09:00', endTime: '12:00', venue: 'Examination Hall A', type: 'Final' },
      { id: 3, date: '2025-02-14', subject: 'Science', startTime: '09:00', endTime: '12:00', venue: 'Examination Hall B', type: 'Final' },
      { id: 4, date: '2025-02-16', subject: 'Social Studies', startTime: '09:00', endTime: '12:00', venue: 'Examination Hall A', type: 'Final' },
      { id: 5, date: '2025-02-18', subject: 'Hindi', startTime: '09:00', endTime: '12:00', venue: 'Examination Hall B', type: 'Final' },
      { id: 6, date: '2025-02-20', subject: 'Computer Science', startTime: '09:00', endTime: '11:00', venue: 'Computer Lab', type: 'Final' },
    ];
  }

  // ============ HOLIDAYS ============
  static async getHolidays() {
    await delay(300);

    return [
      { id: 1, date: '2025-01-26', name: 'Republic Day', type: 'national', description: 'National holiday celebrating the adoption of the Constitution' },
      { id: 2, date: '2025-02-26', name: 'Maha Shivaratri', type: 'religious', description: 'Hindu festival dedicated to Lord Shiva' },
      { id: 3, date: '2025-03-14', name: 'Holi', type: 'religious', description: 'Festival of colors' },
      { id: 4, date: '2025-03-31', name: 'Id-ul-Fitr', type: 'religious', description: 'End of Ramadan' },
      { id: 5, date: '2025-04-06', name: 'Ram Navami', type: 'religious', description: 'Birth of Lord Rama' },
      { id: 6, date: '2025-04-10', name: 'Mahavir Jayanti', type: 'religious', description: 'Birth of Lord Mahavira' },
      { id: 7, date: '2025-04-14', name: 'Ambedkar Jayanti', type: 'national', description: 'Birth anniversary of Dr. B.R. Ambedkar' },
      { id: 8, date: '2025-04-18', name: 'Good Friday', type: 'religious', description: 'Christian holiday' },
      { id: 9, date: '2025-05-01', name: 'May Day', type: 'national', description: 'International Workers Day' },
      { id: 10, date: '2025-05-12', name: 'Buddha Purnima', type: 'religious', description: 'Birth of Lord Buddha' },
      { id: 11, date: '2025-06-07', name: 'Id-ul-Zuha (Bakrid)', type: 'religious', description: 'Islamic festival of sacrifice' },
      { id: 12, date: '2025-07-06', name: 'Muharram', type: 'religious', description: 'Islamic New Year' },
      { id: 13, date: '2025-08-15', name: 'Independence Day', type: 'national', description: 'National holiday celebrating independence' },
      { id: 14, date: '2025-08-16', name: 'Janmashtami', type: 'religious', description: 'Birth of Lord Krishna' },
      { id: 15, date: '2025-09-05', name: 'Milad-un-Nabi', type: 'religious', description: 'Birth of Prophet Muhammad' },
      { id: 16, date: '2025-10-01', name: 'Dussehra', type: 'religious', description: 'Victory of good over evil' },
      { id: 17, date: '2025-10-02', name: 'Gandhi Jayanti', type: 'national', description: 'Birth anniversary of Mahatma Gandhi' },
      { id: 18, date: '2025-10-20', name: 'Diwali', type: 'religious', description: 'Festival of lights' },
      { id: 19, date: '2025-10-21', name: 'Diwali Holiday', type: 'school', description: 'Extended Diwali holiday' },
      { id: 20, date: '2025-11-01', name: 'Kannada Rajyotsava', type: 'school', description: 'Karnataka Formation Day' },
      { id: 21, date: '2025-11-05', name: 'Guru Nanak Jayanti', type: 'religious', description: 'Birth of Guru Nanak' },
      { id: 22, date: '2025-12-25', name: 'Christmas', type: 'religious', description: 'Christian festival' },
      { id: 23, date: '2025-12-26', name: 'Winter Vacation Begins', type: 'vacation', description: 'Winter vacation from Dec 26 to Jan 1' },
    ];
  }

  // ============ LEAVE REQUESTS ============
  static async getLeaveRequests(userId: string) {
    await delay(300);

    return [
      {
        id: 1,
        studentName: 'John Doe',
        leaveType: 'medical',
        startDate: '2025-01-20',
        endDate: '2025-01-22',
        reason: 'Doctor appointment and recovery from fever',
        status: 'approved',
        appliedOn: '2025-01-18',
        approvedBy: 'Class Teacher - Ms. Sarah',
        approvedOn: '2025-01-19',
        remarks: 'Get well soon. Please submit medical certificate.',
      },
      {
        id: 2,
        studentName: 'John Doe',
        leaveType: 'family',
        startDate: '2025-02-05',
        endDate: '2025-02-07',
        reason: 'Family function - cousin\'s wedding',
        status: 'pending',
        appliedOn: '2025-01-25',
        approvedBy: null,
        approvedOn: null,
        remarks: null,
      },
      {
        id: 3,
        studentName: 'John Doe',
        leaveType: 'personal',
        startDate: '2024-12-15',
        endDate: '2024-12-15',
        reason: 'Personal work',
        status: 'rejected',
        appliedOn: '2024-12-12',
        approvedBy: 'Class Teacher - Ms. Sarah',
        approvedOn: '2024-12-13',
        remarks: 'Cannot approve during exam period. Please reschedule.',
      },
      {
        id: 4,
        studentName: 'John Doe',
        leaveType: 'medical',
        startDate: '2024-11-10',
        endDate: '2024-11-12',
        reason: 'Dental surgery and recovery',
        status: 'approved',
        appliedOn: '2024-11-08',
        approvedBy: 'Class Teacher - Ms. Sarah',
        approvedOn: '2024-11-09',
        remarks: 'Approved. Take care.',
      },
    ];
  }

  static async submitLeaveRequest(request: any) {
    await delay(500);
    return {
      success: true,
      message: 'Leave request submitted successfully',
      id: Date.now(),
    };
  }

  // ============ TEACHERS ============
  static async getTeachers(classId?: string) {
    await delay(300);

    return [
      {
        id: 'teacher-1',
        name: 'Dr. Michael Johnson',
        subject: 'Mathematics',
        email: 'math.teacher@velocityhigh.edu',
        phone: '+91-9876543001',
        avatar: 'https://ui-avatars.com/api/?name=Michael+Johnson&background=0891b2&color=ffffff',
        qualification: 'Ph.D. Mathematics',
        experience: '15 years',
        isClassTeacher: true,
      },
      {
        id: 'teacher-2',
        name: 'Ms. Emily Wilson',
        subject: 'English',
        email: 'english.teacher@velocityhigh.edu',
        phone: '+91-9876543002',
        avatar: 'https://ui-avatars.com/api/?name=Emily+Wilson&background=be185d&color=ffffff',
        qualification: 'M.A. English Literature',
        experience: '10 years',
        isClassTeacher: false,
      },
      {
        id: 'teacher-3',
        name: 'Mr. Rajesh Kumar',
        subject: 'Science',
        email: 'science.teacher@velocityhigh.edu',
        phone: '+91-9876543003',
        avatar: 'https://ui-avatars.com/api/?name=Rajesh+Kumar&background=059669&color=ffffff',
        qualification: 'M.Sc. Physics',
        experience: '12 years',
        isClassTeacher: false,
      },
      {
        id: 'teacher-4',
        name: 'Mrs. Priya Sharma',
        subject: 'Social Studies',
        email: 'social.teacher@velocityhigh.edu',
        phone: '+91-9876543004',
        avatar: 'https://ui-avatars.com/api/?name=Priya+Sharma&background=f59e0b&color=ffffff',
        qualification: 'M.A. History',
        experience: '8 years',
        isClassTeacher: false,
      },
      {
        id: 'teacher-5',
        name: 'Mr. Amit Verma',
        subject: 'Hindi',
        email: 'hindi.teacher@velocityhigh.edu',
        phone: '+91-9876543005',
        avatar: 'https://ui-avatars.com/api/?name=Amit+Verma&background=ef4444&color=ffffff',
        qualification: 'M.A. Hindi',
        experience: '6 years',
        isClassTeacher: false,
      },
      {
        id: 'teacher-6',
        name: 'Ms. Neha Gupta',
        subject: 'Computer Science',
        email: 'cs.teacher@velocityhigh.edu',
        phone: '+91-9876543006',
        avatar: 'https://ui-avatars.com/api/?name=Neha+Gupta&background=6366f1&color=ffffff',
        qualification: 'M.Tech. Computer Science',
        experience: '5 years',
        isClassTeacher: false,
      },
    ];
  }

  // ============ MESSAGES ============
  static async getMessages(userId: string, teacherId?: string) {
    await delay(300);

    const allMessages = [
      {
        id: 1,
        teacherId: 'teacher-1',
        teacherName: 'Dr. Michael Johnson',
        subject: 'Mathematics',
        messages: [
          { id: 1, text: 'Hello, I have a doubt in Chapter 5 - Quadratic Equations', sender: 'parent', timestamp: '2025-01-25T10:30:00' },
          { id: 2, text: 'Sure, please let me know what you need help with.', sender: 'teacher', timestamp: '2025-01-25T11:00:00' },
          { id: 3, text: 'My child is struggling with the formula derivation. Can you suggest any additional practice?', sender: 'parent', timestamp: '2025-01-25T11:15:00' },
          { id: 4, text: 'I recommend practicing problems from RD Sharma. Also, I have uploaded extra worksheets on the portal.', sender: 'teacher', timestamp: '2025-01-25T11:30:00' },
        ],
        lastMessage: 'I recommend practicing problems from RD Sharma.',
        lastMessageTime: '2025-01-25T11:30:00',
        unreadCount: 0,
      },
      {
        id: 2,
        teacherId: 'teacher-2',
        teacherName: 'Ms. Emily Wilson',
        subject: 'English',
        messages: [
          { id: 1, text: 'Good morning! Can we discuss the upcoming essay assignment?', sender: 'parent', timestamp: '2025-01-24T09:00:00' },
          { id: 2, text: 'Good morning! Yes, the essay is on "Environmental Conservation". Word limit is 500 words.', sender: 'teacher', timestamp: '2025-01-24T09:30:00' },
        ],
        lastMessage: 'Good morning! Yes, the essay is on "Environmental Conservation".',
        lastMessageTime: '2025-01-24T09:30:00',
        unreadCount: 1,
      },
    ];

    if (teacherId) {
      return allMessages.find(m => m.teacherId === teacherId) || null;
    }

    return allMessages;
  }

  static async sendMessage(userId: string, teacherId: string, message: string) {
    await delay(300);
    return {
      success: true,
      messageId: Date.now(),
      timestamp: new Date().toISOString(),
    };
  }

  // ============ DASHBOARD STATS ============
  static async getDashboardStats(userId: string, role: string) {
    await delay(300);

    if (role === 'parent') {
      const attendance = await this.getAttendanceRecords('student-1');
      const fees = await this.getStudentFees('student-1');
      const homework = await this.getHomework();
      const notifications = await this.getNotifications();
      const events = await this.getEvents();

      return {
        attendance: attendance.summary.percentage,
        pendingHomework: homework.filter(h => h.status === 'pending').length,
        unreadNotifications: notifications.filter(n => !n.isRead).length,
        upcomingEvents: events.filter(e => new Date(e.startDate) > new Date()).length,
        totalFeesPending: fees.summary.totalPending,
        childrenCount: 1,
      };
    }

    return {
      attendance: 92,
      pendingHomework: 3,
      unreadNotifications: 4,
      upcomingEvents: 5,
    };
  }

  // ============ DIGITAL CONTENT (LMS) ============
  static async getDigitalContent(subjectFilter?: string, typeFilter?: string) {
    await delay(400);

    const content = [
      // Mathematics
      { id: 1, title: 'Introduction to Algebra', subject: 'Mathematics', type: 'video', duration: '25 min', thumbnail: 'https://ui-avatars.com/api/?name=Algebra&background=3b82f6&color=ffffff', progress: 100, description: 'Learn the basics of algebraic expressions and equations.' },
      { id: 2, title: 'Quadratic Equations Practice', subject: 'Mathematics', type: 'quiz', questions: 15, duration: '30 min', thumbnail: 'https://ui-avatars.com/api/?name=Quiz&background=10b981&color=ffffff', progress: 60, description: 'Test your knowledge of quadratic equations.' },
      { id: 3, title: 'Geometry Fundamentals', subject: 'Mathematics', type: 'pdf', pages: 45, thumbnail: 'https://ui-avatars.com/api/?name=Geometry&background=f59e0b&color=ffffff', progress: 30, description: 'Complete guide to basic geometry concepts.' },
      { id: 4, title: 'Calculus Basics Course', subject: 'Mathematics', type: 'course', lessons: 12, duration: '6 hours', thumbnail: 'https://ui-avatars.com/api/?name=Calculus&background=8b5cf6&color=ffffff', progress: 0, description: 'Introduction to differential and integral calculus.' },

      // Science
      { id: 5, title: 'Physics: Laws of Motion', subject: 'Science', type: 'video', duration: '35 min', thumbnail: 'https://ui-avatars.com/api/?name=Physics&background=ef4444&color=ffffff', progress: 100, description: 'Understanding Newton\'s laws of motion with examples.' },
      { id: 6, title: 'Chemistry Lab Safety', subject: 'Science', type: 'pdf', pages: 20, thumbnail: 'https://ui-avatars.com/api/?name=Chemistry&background=06b6d4&color=ffffff', progress: 100, description: 'Essential safety guidelines for chemistry lab.' },
      { id: 7, title: 'Biology: Cell Structure', subject: 'Science', type: 'course', lessons: 8, duration: '4 hours', thumbnail: 'https://ui-avatars.com/api/?name=Biology&background=22c55e&color=ffffff', progress: 75, description: 'Detailed study of cell structure and functions.' },
      { id: 8, title: 'Science Quiz - Chapter 5', subject: 'Science', type: 'quiz', questions: 20, duration: '25 min', thumbnail: 'https://ui-avatars.com/api/?name=SciQuiz&background=ec4899&color=ffffff', progress: 0, description: 'Chapter 5 assessment quiz.' },

      // English
      { id: 9, title: 'Essay Writing Techniques', subject: 'English', type: 'video', duration: '20 min', thumbnail: 'https://ui-avatars.com/api/?name=Essay&background=6366f1&color=ffffff', progress: 50, description: 'Master the art of essay writing.' },
      { id: 10, title: 'Grammar Workbook', subject: 'English', type: 'pdf', pages: 60, thumbnail: 'https://ui-avatars.com/api/?name=Grammar&background=14b8a6&color=ffffff', progress: 40, description: 'Comprehensive grammar exercises and rules.' },
      { id: 11, title: 'Literature Analysis', subject: 'English', type: 'course', lessons: 10, duration: '5 hours', thumbnail: 'https://ui-avatars.com/api/?name=Literature&background=f97316&color=ffffff', progress: 20, description: 'How to analyze literary works effectively.' },

      // Social Studies
      { id: 12, title: 'World History: Ancient Civilizations', subject: 'Social Studies', type: 'video', duration: '45 min', thumbnail: 'https://ui-avatars.com/api/?name=History&background=a855f7&color=ffffff', progress: 0, description: 'Explore ancient civilizations around the world.' },
      { id: 13, title: 'Geography Maps & Atlas', subject: 'Social Studies', type: 'pdf', pages: 80, thumbnail: 'https://ui-avatars.com/api/?name=Geography&background=0ea5e9&color=ffffff', progress: 15, description: 'Comprehensive maps and geographical information.' },

      // Computer Science
      { id: 14, title: 'Python Programming Basics', subject: 'Computer Science', type: 'course', lessons: 15, duration: '8 hours', thumbnail: 'https://ui-avatars.com/api/?name=Python&background=fbbf24&color=000000', progress: 90, description: 'Learn Python from scratch with hands-on exercises.' },
      { id: 15, title: 'Web Development Quiz', subject: 'Computer Science', type: 'quiz', questions: 25, duration: '40 min', thumbnail: 'https://ui-avatars.com/api/?name=WebDev&background=84cc16&color=ffffff', progress: 0, description: 'Test your HTML, CSS, and JavaScript knowledge.' },
    ];

    let filtered = content;

    if (subjectFilter && subjectFilter !== 'All') {
      filtered = filtered.filter(c => c.subject === subjectFilter);
    }

    if (typeFilter && typeFilter !== 'All') {
      filtered = filtered.filter(c => c.type === typeFilter);
    }

    return filtered;
  }

  // ============ ONLINE PAYMENT ============
  static async initiatePayment(feeIds: number[], paymentMethod: string, amount: number) {
    await delay(1500); // Simulate payment processing

    // Simulate 95% success rate
    const isSuccess = Math.random() < 0.95;

    if (!isSuccess) {
      throw new Error('Payment failed. Please try again.');
    }

    return {
      success: true,
      transactionId: `TXN${Date.now()}`,
      amount,
      paymentMethod,
      timestamp: new Date().toISOString(),
      receiptNumber: `RCP${Math.floor(Math.random() * 100000)}`,
    };
  }

  static async getPaymentHistory(studentId: string) {
    await delay(300);

    return [
      {
        id: 1,
        transactionId: 'TXN1705312800000',
        amount: 5000,
        paymentMethod: 'UPI',
        status: 'success',
        date: '2025-01-15',
        receiptNumber: 'RCP12345',
        description: 'Tuition Fee - January 2025',
      },
      {
        id: 2,
        transactionId: 'TXN1704708000000',
        amount: 500,
        paymentMethod: 'Card',
        status: 'success',
        date: '2025-01-08',
        receiptNumber: 'RCP12289',
        description: 'Library Fee',
      },
      {
        id: 3,
        transactionId: 'TXN1701936000000',
        amount: 15000,
        paymentMethod: 'Net Banking',
        status: 'success',
        date: '2024-12-07',
        receiptNumber: 'RCP11987',
        description: 'Annual Fee',
      },
      {
        id: 4,
        transactionId: 'TXN1699257600000',
        amount: 2000,
        paymentMethod: 'UPI',
        status: 'failed',
        date: '2024-11-06',
        receiptNumber: null,
        description: 'Transport Fee - Failed Transaction',
      },
    ];
  }

  // ============ APPOINTMENTS ============
  static async getAvailableSlots(staffId: string, date: string) {
    await delay(300);

    // Generate available slots for the given date
    const slots = [
      { id: 1, time: '09:00 AM', available: true },
      { id: 2, time: '09:30 AM', available: false },
      { id: 3, time: '10:00 AM', available: true },
      { id: 4, time: '10:30 AM', available: true },
      { id: 5, time: '11:00 AM', available: false },
      { id: 6, time: '11:30 AM', available: true },
      { id: 7, time: '02:00 PM', available: true },
      { id: 8, time: '02:30 PM', available: true },
      { id: 9, time: '03:00 PM', available: false },
      { id: 10, time: '03:30 PM', available: true },
      { id: 11, time: '04:00 PM', available: true },
    ];

    return slots;
  }

  static async getStaffForAppointments() {
    await delay(300);

    return [
      { id: 'principal-1', name: 'Dr. David Brown', role: 'Principal', avatar: 'https://ui-avatars.com/api/?name=David+Brown&background=1f2937&color=ffffff', department: 'Administration' },
      { id: 'teacher-1', name: 'Dr. Michael Johnson', role: 'Class Teacher', avatar: 'https://ui-avatars.com/api/?name=Michael+Johnson&background=0891b2&color=ffffff', department: 'Mathematics', isClassTeacher: true },
      { id: 'teacher-2', name: 'Ms. Emily Wilson', role: 'Teacher', avatar: 'https://ui-avatars.com/api/?name=Emily+Wilson&background=be185d&color=ffffff', department: 'English' },
      { id: 'teacher-3', name: 'Mr. Rajesh Kumar', role: 'Teacher', avatar: 'https://ui-avatars.com/api/?name=Rajesh+Kumar&background=059669&color=ffffff', department: 'Science' },
      { id: 'counselor-1', name: 'Dr. Sarah Miller', role: 'Counselor', avatar: 'https://ui-avatars.com/api/?name=Sarah+Miller&background=7c3aed&color=ffffff', department: 'Counseling' },
    ];
  }

  static async getAppointments(userId: string) {
    await delay(300);

    return [
      {
        id: 1,
        staffId: 'teacher-1',
        staffName: 'Dr. Michael Johnson',
        staffRole: 'Class Teacher',
        date: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
        time: '10:00 AM',
        purpose: 'Academic',
        notes: 'Discuss mathematics improvement plan',
        status: 'confirmed',
        createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      },
      {
        id: 2,
        staffId: 'principal-1',
        staffName: 'Dr. David Brown',
        staffRole: 'Principal',
        date: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
        time: '11:30 AM',
        purpose: 'General',
        notes: 'School transfer inquiry',
        status: 'pending',
        createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
      },
      {
        id: 3,
        staffId: 'counselor-1',
        staffName: 'Dr. Sarah Miller',
        staffRole: 'Counselor',
        date: new Date(Date.now() - 5 * 86400000).toISOString().split('T')[0],
        time: '02:30 PM',
        purpose: 'Behavioral',
        notes: 'Career counseling session',
        status: 'completed',
        createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
      },
      {
        id: 4,
        staffId: 'teacher-2',
        staffName: 'Ms. Emily Wilson',
        staffRole: 'Teacher',
        date: new Date(Date.now() - 10 * 86400000).toISOString().split('T')[0],
        time: '03:00 PM',
        purpose: 'Academic',
        notes: 'English essay feedback',
        status: 'cancelled',
        createdAt: new Date(Date.now() - 15 * 86400000).toISOString(),
      },
    ];
  }

  static async bookAppointment(data: { staffId: string; date: string; time: string; purpose: string; notes: string }) {
    await delay(500);

    return {
      success: true,
      appointmentId: Date.now(),
      message: 'Appointment booked successfully. You will receive a confirmation shortly.',
    };
  }

  static async cancelAppointment(appointmentId: number) {
    await delay(400);

    return {
      success: true,
      message: 'Appointment cancelled successfully.',
    };
  }

  // ============ SUPPORT TICKETS ============
  static async getSupportTickets(userId: string) {
    await delay(300);

    return [
      {
        id: 1,
        ticketNumber: 'TKT-2025-001',
        subject: 'Unable to access exam results',
        category: 'Technical',
        priority: 'High',
        status: 'In Progress',
        createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
        updatedAt: new Date(Date.now() - 1 * 86400000).toISOString(),
        description: 'I am unable to view my exam results in the app. It shows an error message.',
        messages: [
          { id: 1, sender: 'user', message: 'I am unable to view my exam results in the app. It shows an error message.', timestamp: new Date(Date.now() - 2 * 86400000).toISOString() },
          { id: 2, sender: 'support', message: 'Thank you for reaching out. We are looking into this issue. Can you please share a screenshot of the error?', timestamp: new Date(Date.now() - 1.5 * 86400000).toISOString() },
          { id: 3, sender: 'user', message: 'Attached the screenshot. The error says "Results not found".', timestamp: new Date(Date.now() - 1 * 86400000).toISOString() },
        ],
      },
      {
        id: 2,
        ticketNumber: 'TKT-2025-002',
        subject: 'Fee payment not reflecting',
        category: 'Administrative',
        priority: 'Medium',
        status: 'Open',
        createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
        updatedAt: new Date(Date.now() - 5 * 86400000).toISOString(),
        description: 'I made a fee payment 3 days ago but it still shows as pending in the app.',
        messages: [
          { id: 1, sender: 'user', message: 'I made a fee payment 3 days ago but it still shows as pending in the app.', timestamp: new Date(Date.now() - 5 * 86400000).toISOString() },
        ],
      },
      {
        id: 3,
        ticketNumber: 'TKT-2024-089',
        subject: 'Request for additional study materials',
        category: 'Academic',
        priority: 'Low',
        status: 'Resolved',
        createdAt: new Date(Date.now() - 15 * 86400000).toISOString(),
        updatedAt: new Date(Date.now() - 10 * 86400000).toISOString(),
        description: 'Please provide additional practice papers for mathematics.',
        messages: [
          { id: 1, sender: 'user', message: 'Please provide additional practice papers for mathematics.', timestamp: new Date(Date.now() - 15 * 86400000).toISOString() },
          { id: 2, sender: 'support', message: 'We have uploaded additional practice papers in the Digital Content section.', timestamp: new Date(Date.now() - 12 * 86400000).toISOString() },
          { id: 3, sender: 'user', message: 'Thank you! I can see them now.', timestamp: new Date(Date.now() - 10 * 86400000).toISOString() },
        ],
      },
      {
        id: 4,
        ticketNumber: 'TKT-2024-075',
        subject: 'Feedback on new app features',
        category: 'Feedback',
        priority: 'Low',
        status: 'Closed',
        createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
        updatedAt: new Date(Date.now() - 25 * 86400000).toISOString(),
        description: 'The new attendance feature is very helpful. Great work!',
        messages: [
          { id: 1, sender: 'user', message: 'The new attendance feature is very helpful. Great work!', timestamp: new Date(Date.now() - 30 * 86400000).toISOString() },
          { id: 2, sender: 'support', message: 'Thank you for your positive feedback! We appreciate it.', timestamp: new Date(Date.now() - 25 * 86400000).toISOString() },
        ],
      },
    ];
  }

  static async createSupportTicket(data: { subject: string; category: string; priority: string; description: string }) {
    await delay(500);

    return {
      success: true,
      ticketId: Date.now(),
      ticketNumber: `TKT-2025-${Math.floor(Math.random() * 900) + 100}`,
      message: 'Your support ticket has been created successfully. Our team will respond shortly.',
    };
  }

  static async addTicketReply(ticketId: number, message: string) {
    await delay(400);

    return {
      success: true,
      messageId: Date.now(),
      timestamp: new Date().toISOString(),
    };
  }

  // ============ TEACHER: CLASS & MAPPING METHODS ============

  /**
   * Get classes assigned to a teacher
   */
  static async getTeacherClasses(teacherId: string | number): Promise<ClassInfo[]> {
    await delay(300);

    const tid = String(teacherId);

    // If 'all' is passed, return all classes (for admin/management views)
    if (tid === 'all') {
      return CLASSES;
    }

    const resolvedTeacherId = resolveTeacherId(tid);

    // Get unique class IDs for this teacher
    const classIds = [...new Set(
      CLASS_TEACHER_MAPPING
        .filter(m => m.teacherId === resolvedTeacherId)
        .map(m => m.classId)
    )];

    // If no classes found for this teacher, return all classes as fallback
    if (classIds.length === 0) {
      return CLASSES;
    }

    return CLASSES.filter(c => classIds.includes(c.id));
  }

  /**
   * Get class-teacher-subject mapping
   */
  static async getClassTeacherMapping(): Promise<ClassTeacherMapping[]> {
    await delay(200);
    return CLASS_TEACHER_MAPPING;
  }

  /**
   * Get teachers for a student's class (for parent messaging)
   */
  static async getTeachersForStudent(studentId: string, classId: string): Promise<{ teacherId: string; teacherName: string; subject: string; isClassTeacher: boolean }[]> {
    await delay(300);

    return CLASS_TEACHER_MAPPING
      .filter(m => m.classId === classId)
      .map(m => ({
        teacherId: m.teacherId,
        teacherName: m.teacherName,
        subject: m.subject,
        isClassTeacher: m.isClassTeacher,
      }));
  }

  // ============ TEACHER: ATTENDANCE METHODS ============

  /**
   * Get students for a class
   */
  static async getClassStudents(classId: string): Promise<Student[]> {
    await delay(300);
    return getStudentsForClass(classId);
  }

  /**
   * Get attendance for a class on a specific date
   */
  static async getClassAttendance(classId: string, date: string): Promise<{ records: AttendanceRecord[]; lastUpdated: { by: string; byName: string; at: string } | null }> {
    await delay(300);

    const key = `${classId}-${date}`;
    const stored = ATTENDANCE_STORAGE[key];

    if (stored) {
      return { records: stored.records, lastUpdated: stored.lastUpdated };
    }

    return { records: [], lastUpdated: null };
  }

  /**
   * Mark attendance for a class
   */
  static async markAttendance(
    classId: string,
    date: string,
    records: AttendanceRecord[],
    teacherId: string,
    teacherName: string
  ): Promise<{ success: boolean }> {
    await delay(500);

    const key = `${classId}-${date}`;
    ATTENDANCE_STORAGE[key] = {
      records,
      lastUpdated: {
        by: teacherId,
        byName: teacherName,
        at: new Date().toISOString(),
      },
    };

    // Log initial entry
    ATTENDANCE_HISTORY.push({
      id: ATTENDANCE_HISTORY.length + 1,
      classId,
      date,
      updatedBy: teacherId,
      updatedByName: teacherName,
      updatedAt: new Date().toISOString(),
      changes: records.map(r => ({
        studentId: r.studentId,
        studentName: r.studentName,
        oldStatus: 'not marked',
        newStatus: r.status,
      })),
    });

    return { success: true };
  }

  /**
   * Update attendance (with tracking)
   */
  static async updateAttendance(
    classId: string,
    date: string,
    records: AttendanceRecord[],
    teacherId: string,
    teacherName: string,
    reason: string
  ): Promise<{ success: boolean }> {
    await delay(500);

    const key = `${classId}-${date}`;
    const existing = ATTENDANCE_STORAGE[key];

    // Track changes
    const changes: { studentId: string; studentName: string; oldStatus: string; newStatus: string }[] = [];
    if (existing) {
      records.forEach(newRecord => {
        const oldRecord = existing.records.find(r => r.studentId === newRecord.studentId);
        if (oldRecord && oldRecord.status !== newRecord.status) {
          changes.push({
            studentId: newRecord.studentId,
            studentName: newRecord.studentName,
            oldStatus: oldRecord.status,
            newStatus: newRecord.status,
          });
        }
      });
    }

    // Update storage
    ATTENDANCE_STORAGE[key] = {
      records,
      lastUpdated: {
        by: teacherId,
        byName: teacherName,
        at: new Date().toISOString(),
      },
    };

    // Log update
    if (changes.length > 0) {
      ATTENDANCE_HISTORY.push({
        id: ATTENDANCE_HISTORY.length + 1,
        classId,
        date,
        updatedBy: teacherId,
        updatedByName: teacherName,
        updatedAt: new Date().toISOString(),
        changes,
        reason,
      });
    }

    return { success: true };
  }

  /**
   * Get attendance modification history
   */
  static async getAttendanceHistory(classId: string, date: string): Promise<AttendanceUpdateLog[]> {
    await delay(300);
    return ATTENDANCE_HISTORY.filter(h => h.classId === classId && h.date === date);
  }

  // ============ TEACHER: ASSIGNMENT METHODS ============

  /**
   * Get assignments created by a teacher
   */
  static async getTeacherAssignments(teacherId: string | number): Promise<Assignment[]> {
    await delay(400);
    const resolved = resolveTeacherId(teacherId);
    return TEACHER_ASSIGNMENTS.filter(a => a.createdBy === resolved || a.createdBy === String(teacherId));
  }

  /**
   * Get all assignments for teacher's classes
   */
  static async getAssignmentsForTeacher(teacherId: string | number): Promise<Assignment[]> {
    await delay(400);

    // Get classes this teacher teaches
    const resolved = resolveTeacherId(teacherId);
    const teacherClasses = CLASS_TEACHER_MAPPING
      .filter(m => m.teacherId === resolved)
      .map(m => m.classId);

    // If no mapping found, return all assignments as fallback
    if (teacherClasses.length === 0) return TEACHER_ASSIGNMENTS;

    // Return assignments for these classes (could be created by any teacher)
    return TEACHER_ASSIGNMENTS.filter(a => teacherClasses.includes(a.classId));
  }

  /**
   * Create a new assignment or homework
   */
  static async createAssignment(data: {
    title: string;
    description: string;
    subject: string;
    classId: string;
    dueDate: string;
    maxMarks: number;
    type: 'assignment' | 'homework';
    createdBy: string;
  }): Promise<{ success: boolean; id: number }> {
    await delay(500);

    const classInfo = CLASSES.find(c => c.id === data.classId);
    const newAssignment: Assignment = {
      id: TEACHER_ASSIGNMENTS.length + 1,
      ...data,
      className: classInfo?.name || data.classId,
      createdAt: new Date().toISOString(),
      submissionCount: 0,
      gradedCount: 0,
    };

    TEACHER_ASSIGNMENTS.push(newAssignment);

    return { success: true, id: newAssignment.id };
  }

  /**
   * Get submissions for an assignment
   */
  static async getAssignmentSubmissions(assignmentId: number): Promise<Submission[]> {
    await delay(300);
    return SUBMISSIONS.filter(s => s.assignmentId === assignmentId);
  }

  /**
   * Grade an assignment submission
   */
  static async gradeAssignment(
    submissionId: number,
    marks: number,
    feedback: string,
    gradedBy: string
  ): Promise<{ success: boolean }> {
    await delay(400);

    const submission = SUBMISSIONS.find(s => s.id === submissionId);
    if (submission) {
      submission.marks = marks;
      submission.feedback = feedback;
      submission.gradedBy = gradedBy;
      submission.gradedAt = new Date().toISOString();
      submission.status = 'graded';

      // Update assignment graded count
      const assignment = TEACHER_ASSIGNMENTS.find(a => a.id === submission.assignmentId);
      if (assignment) {
        assignment.gradedCount++;
      }
    }

    return { success: true };
  }

  // ============ TEACHER: EXAM MARKS METHODS ============

  /**
   * Get exams needing marks from teacher
   */
  static async getExamsToGrade(teacherId: string): Promise<ExamForGrading[]> {
    await delay(300);

    // Get subjects this teacher teaches
    const resolved = teacherId === 'all' ? 'all' : resolveTeacherId(teacherId);
    if (resolved === 'all') return EXAMS_FOR_GRADING;

    const teacherSubjects = CLASS_TEACHER_MAPPING
      .filter(m => m.teacherId === resolved)
      .map(m => ({ classId: m.classId, subject: m.subject }));

    if (teacherSubjects.length === 0) return EXAMS_FOR_GRADING;

    return EXAMS_FOR_GRADING.filter(exam =>
      teacherSubjects.some(ts => ts.classId === exam.classId && ts.subject === exam.subject)
    );
  }

  /**
   * Get students for marks entry
   */
  static async getExamStudents(examId: number, classId: string): Promise<StudentMark[]> {
    await delay(300);

    const key = `${examId}-${classId}`;
    if (EXAM_MARKS[key]) {
      return EXAM_MARKS[key];
    }

    // Generate empty marks for all students
    const students = getStudentsForClass(classId);
    return students.map(s => ({
      studentId: s.id,
      studentName: s.name,
      rollNumber: s.rollNumber,
      marks: null,
      grade: null,
    }));
  }

  /**
   * Save exam marks
   */
  static async saveExamMarks(
    examId: number,
    classId: string,
    marks: StudentMark[],
    teacherId: string
  ): Promise<{ success: boolean }> {
    await delay(500);

    const key = `${examId}-${classId}`;
    EXAM_MARKS[key] = marks;

    // Update exam status
    const exam = EXAMS_FOR_GRADING.find(e => e.id === examId);
    if (exam) {
      const hasAllMarks = marks.every(m => m.marks !== null);
      exam.status = hasAllMarks ? 'completed' : 'in_progress';
    }

    return { success: true };
  }

  /**
   * Publish exam results
   */
  static async publishResults(examId: number, classId: string): Promise<{ success: boolean }> {
    await delay(400);

    const exam = EXAMS_FOR_GRADING.find(e => e.id === examId);
    if (exam) {
      exam.status = 'published';
    }

    return { success: true };
  }

  // ============ TEACHER: EXAM TIMETABLE MANAGEMENT ============

  /**
   * Create exam schedule
   */
  static async createExamSchedule(data: {
    name: string;
    type: string;
    subject: string;
    classId: string;
    date: string;
    startTime?: string;
    endTime?: string;
    venue?: string;
    maxMarks?: number;
    subjects?: { name: string; maxMarks: number }[];
  }): Promise<{ success: boolean; id: number }> {
    await delay(500);

    const classInfo = CLASSES.find(c => c.id === data.classId);

    // If subjects array provided, create one exam entry per subject
    if (data.subjects && data.subjects.length > 0) {
      const ids: number[] = [];
      for (const subj of data.subjects) {
        const newExam: ExamForGrading = {
          id: EXAMS_FOR_GRADING.length + 1,
          name: data.name,
          type: data.type,
          subject: subj.name,
          classId: data.classId,
          className: classInfo?.name || data.classId,
          date: data.date,
          maxMarks: subj.maxMarks,
          status: 'pending',
        };
        EXAMS_FOR_GRADING.push(newExam);
        ids.push(newExam.id);
      }
      return { success: true, id: ids[0] };
    }

    const newExam: ExamForGrading = {
      id: EXAMS_FOR_GRADING.length + 1,
      name: data.name,
      type: data.type,
      subject: data.subject,
      classId: data.classId,
      className: classInfo?.name || data.classId,
      date: data.date,
      maxMarks: data.maxMarks || (data.type === 'Unit Test' ? 25 : 100),
      status: 'pending',
    };

    EXAMS_FOR_GRADING.push(newExam);

    return { success: true, id: newExam.id };
  }

  /**
   * Update exam schedule
   */
  static async updateExamSchedule(examId: number, data: Partial<{
    name: string;
    date: string;
    startTime: string;
    endTime: string;
    venue: string;
  }>): Promise<{ success: boolean }> {
    await delay(400);

    const exam = EXAMS_FOR_GRADING.find(e => e.id === examId);
    if (exam) {
      if (data.name) exam.name = data.name;
      if (data.date) exam.date = data.date;
    }

    return { success: true };
  }

  /**
   * Delete exam schedule
   */
  static async deleteExamSchedule(examId: number): Promise<{ success: boolean }> {
    await delay(300);

    const index = EXAMS_FOR_GRADING.findIndex(e => e.id === examId);
    if (index > -1) {
      EXAMS_FOR_GRADING.splice(index, 1);
    }

    return { success: true };
  }

  // ============ TEACHER: ANNOUNCEMENTS ============

  /**
   * Get announcements
   */
  static async getAnnouncements(filters?: { role?: string; classId?: string }): Promise<Announcement[]> {
    await delay(300);

    let filtered = ANNOUNCEMENTS.filter(a => a.isPublished);

    if (filters?.classId) {
      filtered = filtered.filter(a =>
        !a.classFilter || a.classFilter.length === 0 || a.classFilter.includes(filters.classId!)
      );
    }

    return filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  /**
   * Get announcements created by teacher
   */
  static async getTeacherAnnouncements(teacherId: string): Promise<Announcement[]> {
    await delay(300);
    return ANNOUNCEMENTS.filter(a => a.createdBy === teacherId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  /**
   * Create announcement
   */
  static async createAnnouncement(data: {
    title: string;
    content: string;
    targetAudience: 'all' | 'parents' | 'students' | 'teachers';
    classFilter?: string[];
    createdBy: string;
    createdByName: string;
    scheduledFor?: string;
  }): Promise<{ success: boolean; id: number }> {
    await delay(500);

    const newAnnouncement: Announcement = {
      id: ANNOUNCEMENTS.length + 1,
      ...data,
      createdAt: new Date().toISOString(),
      isPublished: !data.scheduledFor || new Date(data.scheduledFor) <= new Date(),
    };

    ANNOUNCEMENTS.push(newAnnouncement);

    return { success: true, id: newAnnouncement.id };
  }

  /**
   * Update announcement
   */
  static async updateAnnouncement(id: number, data: Partial<{
    title: string;
    content: string;
    targetAudience: 'all' | 'parents' | 'students' | 'teachers';
    classFilter?: string[];
  }>): Promise<{ success: boolean }> {
    await delay(400);

    const announcement = ANNOUNCEMENTS.find(a => a.id === id);
    if (announcement) {
      Object.assign(announcement, data);
    }

    return { success: true };
  }

  /**
   * Delete announcement
   */
  static async deleteAnnouncement(id: number): Promise<{ success: boolean }> {
    await delay(300);

    const index = ANNOUNCEMENTS.findIndex(a => a.id === id);
    if (index > -1) {
      ANNOUNCEMENTS.splice(index, 1);
    }

    return { success: true };
  }

  // ============ TEACHER: DASHBOARD STATS ============

  /**
   * Get teacher-specific dashboard stats
   */
  static async getTeacherDashboardStats(teacherId: string): Promise<TeacherStats> {
    await delay(400);

    // Get teacher's classes
    const resolved = resolveTeacherId(teacherId);
    const teacherMappings = CLASS_TEACHER_MAPPING.filter(m => m.teacherId === resolved);
    const teacherClassIds = [...new Set(teacherMappings.map(m => m.classId))];

    // Today's classes (simulated)
    const todayClasses = teacherMappings.slice(0, 4).map((m, i) => ({
      classId: m.classId,
      className: CLASSES.find(c => c.id === m.classId)?.name || m.classId,
      subject: m.subject,
      time: `${8 + i}:30 - ${9 + i}:15`,
    }));

    // Check attendance status for today
    const today = new Date().toISOString().split('T')[0];
    const classesWithoutAttendance = teacherClassIds.filter(classId => {
      const key = `${classId}-${today}`;
      return !ATTENDANCE_STORAGE[key];
    });

    // Count pending assignments to grade
    const teacherAssignments = TEACHER_ASSIGNMENTS.filter(a => a.createdBy === teacherId);
    const pendingToGrade = teacherAssignments.reduce((sum, a) => sum + (a.submissionCount - a.gradedCount), 0);

    // Count upcoming exams
    const upcomingExams = EXAMS_FOR_GRADING.filter(e =>
      teacherMappings.some(m => m.classId === e.classId && m.subject === e.subject) &&
      new Date(e.date) >= new Date()
    ).length;

    // Total students
    const totalStudents = teacherClassIds.reduce((sum, classId) => {
      const classInfo = CLASSES.find(c => c.id === classId);
      return sum + (classInfo?.studentCount || 0);
    }, 0);

    return {
      todaysClasses: todayClasses,
      pendingAssignmentsToGrade: pendingToGrade,
      classesWithoutAttendance,
      upcomingExams,
      totalStudents,
      messagesCount: 5, // Mock value
    };
  }

  // ============ TEACHER: MESSAGING WITH SMART ROUTING ============

  /**
   * Get messages for teacher grouped by class
   */
  static async getTeacherMessages(teacherId: string): Promise<{
    classId: string;
    className: string;
    subject: string;
    conversations: {
      parentId: string;
      parentName: string;
      studentName: string;
      lastMessage: string;
      lastMessageTime: string;
      unreadCount: number;
    }[];
  }[]> {
    await delay(400);

    // Get teacher's class mappings
    const resolved = resolveTeacherId(teacherId);
    const mappings = CLASS_TEACHER_MAPPING.filter(m => m.teacherId === resolved);

    // Generate mock conversations for each class
    return mappings.map(m => {
      const classInfo = CLASSES.find(c => c.id === m.classId);
      const students = getStudentsForClass(m.classId).slice(0, 3);

      return {
        classId: m.classId,
        className: classInfo?.name || m.classId,
        subject: m.subject,
        conversations: students.map((s, idx) => ({
          parentId: s.parentId,
          parentName: `Parent of ${s.name}`,
          studentName: s.name,
          lastMessage: idx === 0 ? 'Thank you for the update on the homework.' : 'When is the next test scheduled?',
          lastMessageTime: new Date(Date.now() - idx * 86400000).toISOString(),
          unreadCount: idx === 0 ? 0 : idx,
        })),
      };
    });
  }

  /**
   * Send message to teacher (routes based on class+subject)
   */
  static async sendMessageToTeacher(
    studentId: string,
    classId: string,
    subject: string,
    message: string
  ): Promise<{ success: boolean; teacherId: string; teacherName: string }> {
    await delay(400);

    // Find the teacher for this class+subject
    const mapping = CLASS_TEACHER_MAPPING.find(m => m.classId === classId && m.subject === subject);

    if (!mapping) {
      throw new Error(`No teacher found for ${subject} in class ${classId}`);
    }

    return {
      success: true,
      teacherId: mapping.teacherId,
      teacherName: mapping.teacherName,
    };
  }
}