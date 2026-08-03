import mongoose from 'mongoose';
import { env } from '../src/config/env.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { categoryService } from '../src/features/categories/category.service.js';
import { courseService } from '../src/features/courses/course.service.js';
import { enrollmentService } from '../src/features/enrollments/enrollment.service.js';
import { authService } from '../src/features/auth/auth.service.js';
import User from '../src/models/user.model.js';
import Course from '../src/features/courses/course.model.js';
import Enrollment from '../src/features/enrollments/enrollment.model.js';
import Order from '../src/features/payments/order.model.js';

const CATEGORIES = [
  { name: 'Development', description: 'Web, mobile, and software engineering courses', color: '#4f46e5', subcategories: ['Web Development', 'Mobile Development', 'Backend', 'DevOps'] },
  { name: 'Business', description: 'Entrepreneurship, finance, and management', color: '#0ea5e9', subcategories: ['Entrepreneurship', 'Finance', 'Marketing', 'Management'] },
  { name: 'Design', description: 'UI/UX, graphic design, and creative tools', color: '#ec4899', subcategories: ['UI/UX', 'Graphic Design', 'Web Design'] },
  { name: 'Data Science', description: 'Data analysis, ML, and AI foundations', color: '#10b981', subcategories: ['Machine Learning', 'Data Analysis', 'AI'] },
  { name: 'Marketing', description: 'Digital marketing, SEO, and growth', color: '#f59e0b', subcategories: ['SEO', 'Social Media', 'Content Marketing'] },
];

const DEMO_COURSES = [
  {
    title: 'The Complete JavaScript Course',
    shortDescription: 'Master JavaScript from zero to hero with modern ES2024+, projects and real-world challenges.',
    description: 'This comprehensive course takes you from the very basics of JavaScript all the way to advanced concepts like closures, prototypes, async programming and modules. Build real projects as you learn.',
    category: 'Development',
    subcategory: 'Web Development',
    level: 'beginner',
    tags: ['javascript', 'es2024', 'web development'],
    requirements: ['No prior programming experience required', 'A computer with internet access'],
    outcomes: ['Write clean, modern JavaScript', 'Understand closures, prototypes and async/await', 'Build interactive web applications'],
    price: 19.99,
    isFree: false,
    thumbnail: 'https://picsum.photos/seed/js-course/640/360',
    modules: [
      { title: 'Getting Started', lessons: [
        { title: 'Introduction to JavaScript', type: 'video', duration: 320, videoUrl: 'https://www.youtube.com/embed/PkZNo7MFNFg', isPreview: true },
        { title: 'Setting Up Your Environment', type: 'text', duration: 240, content: 'Install Node.js and VS Code. Open your terminal and verify with node --version. That is all you need to follow along.' },
        { title: 'Course Resources', type: 'pdf', duration: 60, resourceUrl: 'https://example.com/js-starter.zip' },
      ]},
      { title: 'Core Concepts', lessons: [
        { title: 'Variables and Data Types', type: 'video', duration: 540, videoUrl: 'https://www.youtube.com/embed/edlFMyzxLzs' },
        { title: 'Functions and Scope', type: 'text', duration: 300, content: 'Functions are first-class citizens in JavaScript. Learn declaration, expressions, arrow functions and lexical scoping.' },
        { title: 'Objects and Prototypes', type: 'video', duration: 480, videoUrl: 'https://www.youtube.com/embed/InBXu7WS9kI' },
      ]},
      { title: 'Advanced Topics', lessons: [
        { title: 'Async JavaScript Deep Dive', type: 'video', duration: 720, videoUrl: 'https://www.youtube.com/embed/8aGhZQkoFbQ' },
        { title: 'Final Capstone Project', type: 'assignment', duration: 2400, content: 'Build a task management app using everything you have learned, then submit it for review.' },
      ]},
    ],
  },
  {
    title: 'React & TypeScript Masterclass',
    shortDescription: 'Build scalable modern applications with React 19, TypeScript and the latest tooling.',
    description: 'Learn how professional teams build React applications: components, hooks, state management, routing, testing and deployment. All examples use TypeScript.',
    category: 'Development',
    subcategory: 'Web Development',
    level: 'intermediate',
    tags: ['react', 'typescript', 'frontend'],
    requirements: ['Basic JavaScript knowledge'],
    outcomes: ['Build typed React applications', 'Manage state with Redux Toolkit and TanStack Query', 'Write tests with React Testing Library'],
    price: 24.99,
    isFree: false,
    thumbnail: 'https://picsum.photos/seed/react-ts/640/360',
    modules: [
      { title: 'React Foundations', lessons: [
        { title: 'Why React 19', type: 'video', duration: 280, videoUrl: 'https://www.youtube.com/embed/SqcY0GlETPk', isPreview: true },
        { title: 'Components and Props', type: 'text', duration: 260, content: 'Components are the building blocks. Understand function components, props, and the rendering model.' },
      ]},
      { title: 'State and Effects', lessons: [
        { title: 'useState and useReducer', type: 'video', duration: 520, videoUrl: 'https://www.youtube.com/embed/SqcY0GlETPk' },
        { title: 'Data Fetching with TanStack Query', type: 'text', duration: 340, content: 'TanStack Query handles caching, background updates and server state with a declarative API.' },
      ]},
    ],
  },
  {
    title: 'UI/UX Design Fundamentals',
    shortDescription: 'Learn the principles of great interface and user experience design.',
    description: 'A practical introduction to user-centered design: research, wireframes, visual hierarchy, color and typography systems, and handoff.',
    category: 'Design',
    subcategory: 'UI/UX',
    level: 'beginner',
    tags: ['ui', 'ux', 'design'],
    requirements: [],
    outcomes: ['Design user flows and wireframes', 'Apply color and typography systems', 'Prototype interactive interfaces'],
    price: 0,
    isFree: true,
    thumbnail: 'https://picsum.photos/seed/ui-ux/640/360',
    modules: [
      { title: 'Design Thinking', lessons: [
        { title: 'What is Design Thinking?', type: 'video', duration: 380, videoUrl: 'https://www.youtube.com/embed/UAinLaT42xY', isPreview: true },
        { title: 'User Research Basics', type: 'text', duration: 300, content: 'Talk to users, build personas, and identify pain points before touching pixels.' },
      ]},
      { title: 'Visual Design', lessons: [
        { title: 'Color and Typography', type: 'video', duration: 450, videoUrl: 'https://www.youtube.com/embed/BNZCq8SpFv0' },
        { title: 'Handoff to Developers', type: 'text', duration: 200, content: 'Prepare specs, assets and documentation so engineers can implement your design faithfully.' },
      ]},
    ],
  },
];

const DEMO_STUDENT = {
  name: 'Aisha Student',
  email: 'student@demo.com',
  password: 'DemoPass123',
};

const DEMO_INSTRUCTOR = {
  name: 'Priya Instructor',
  email: 'instructor@demo.com',
  password: 'DemoPass123',
  role: 'instructor',
};

const DEMO_ADMIN = {
  name: 'Omar Admin',
  email: 'admin@demo.com',
  password: 'DemoPass123',
  role: 'admin',
};

const ensureEnrollment = async (studentId, course) => {
  const existing = await Enrollment.findOne({ student: studentId, course: course._id });
  if (existing) return existing;
  try {
    return await enrollmentService.enroll(studentId, course._id.toString());
  } catch (err) {
    if (err.statusCode === 402) {
      const created = await Enrollment.create({
        student: studentId,
        course: course._id,
        paymentStatus: 'paid',
        paymentProvider: 'stripe',
      });
      await Course.findByIdAndUpdate(course._id, { $inc: { enrollmentCount: 1 } });
      const existingOrder = await Order.findOne({ student: studentId, course: course._id });
      if (!existingOrder) {
        await Order.create({
          student: studentId,
          course: course._id,
          amount: course.price,
          currency: 'usd',
          status: 'paid',
          provider: 'stripe',
          stripeSessionId: `cs_demo_${course.slug}`,
          stripePaymentIntentId: `pi_demo_${course.slug}`,
        });
      }
      return created;
    }
    throw err;
  }
};

const seed = async () => {
  if (process.env.NODE_ENV !== 'production') {
    const existing = await User.countDocuments();
    if (existing > 0) {
      console.log('Database already has data. Skipping seed.');
      await disconnectDB();
      return;
    }
  }

  console.log('Seeding categories...');
  const categoryIds = {};
  for (const cat of CATEGORIES) {
    const created = await categoryService.create(cat);
    categoryIds[cat.name] = created.id;
  }

  console.log('Seeding users...');
  const instructor = await authService.register(DEMO_INSTRUCTOR);
  const student = await authService.register(DEMO_STUDENT);
  const admin = await authService.register(DEMO_ADMIN);

  await User.findByIdAndUpdate(instructor.user.id, { isInstructorApproved: true, isVerified: true });
  await User.findByIdAndUpdate(student.user.id, { isVerified: true });
  await User.findByIdAndUpdate(admin.user.id, { isVerified: true });

  console.log('Seeding courses...');
  const slugs = [];
  for (const demo of DEMO_COURSES) {
    const course = await courseService.createCourse(instructor.user.id, {
      ...demo,
      category: categoryIds[demo.category],
      isFree: demo.isFree,
      price: demo.isFree ? 0 : demo.price,
    });
    for (const moduleData of demo.modules) {
      const createdModule = await courseService.addModule(instructor.user.id, course.id, { title: moduleData.title });
      for (const lesson of moduleData.lessons) {
        await courseService.addLesson(instructor.user.id, course.id, createdModule.id, lesson);
      }
    }
    const published = await courseService.publishCourse(instructor.user.id, course.id);
    await Course.findByIdAndUpdate(published.id, { isApproved: true });
    slugs.push(published.slug);
  }

  console.log('Seeding enrollments...');
  const courses = await Course.find({ slug: { $in: slugs } });
  for (const course of courses) {
    await ensureEnrollment(student.user.id, course);
    const firstLessons = course.modules[0]?.lessons ?? [];
    const toComplete = firstLessons.slice(0, Math.ceil(firstLessons.length / 2));
    for (const lesson of toComplete) {
      await enrollmentService.updateProgress(student.user.id, course._id.toString(), lesson._id.toString());
    }
  }

  console.log('Seed complete.');
  console.log(`  Student:   ${DEMO_STUDENT.email} / ${DEMO_STUDENT.password}`);
  console.log(`  Instructor: ${DEMO_INSTRUCTOR.email} / ${DEMO_INSTRUCTOR.password}`);
  console.log(`  Admin:      ${DEMO_ADMIN.email} / ${DEMO_ADMIN.password}`);
};

connectDB()
  .then(seed)
  .then(() => disconnectDB())
  .catch((err) => {
    console.error('Seed failed:', err);
    disconnectDB().finally(() => process.exit(1));
  });
