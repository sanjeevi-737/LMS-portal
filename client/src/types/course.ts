export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export type CourseLevel = 'beginner' | 'intermediate' | 'advanced';
export type CourseStatus = 'draft' | 'published' | 'archived';
export type LessonType = 'video' | 'text' | 'pdf' | 'quiz' | 'assignment';

export interface Subcategory {
  name: string;
  slug: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string | null;
  color: string;
  courseCount: number;
  subcategories: Subcategory[];
}

export interface InstructorSummary {
  id: string;
  name: string;
  avatar: string | null;
}

export interface CategorySummary {
  id: string;
  name: string;
  slug: string;
}

export interface CourseCardData {
  id: string;
  title: string;
  slug: string;
  thumbnail: string | null;
  level: CourseLevel;
  language: string;
  price: number;
  isFree: boolean;
  averageRating: number;
  ratingCount: number;
  enrollmentCount: number;
  totalLessons: number;
  totalDuration: number;
  instructor: InstructorSummary | null;
  category?: CategorySummary | null;
  shortDescription?: string;
}

export interface CourseListItem extends CourseCardData {
  shortDescription: string;
  tags: string[];
  status: CourseStatus;
  isApproved: boolean;
  isFeatured: boolean;
  adminNote: string | null;
  updatedAt: string;
  category: CategorySummary | null;
  createdAt: string;
  publishedAt: string | null;
}

export interface CourseQuery {
  q?: string;
  category?: string;
  subcategory?: string;
  level?: CourseLevel | '';
  language?: string;
  price?: 'free' | 'paid' | '';
  rating?: number | '';
  sort?: string;
  page?: number;
  limit?: number;
}

export interface CourseLesson {
  id: string;
  title: string;
  type: LessonType;
  order: number;
  duration: number;
  isPreview: boolean;
  isLocked?: boolean;
  videoUrl?: string | null;
  content?: string;
  resourceUrl?: string | null;
}

export interface CourseModule {
  id: string;
  title: string;
  order: number;
  lessons: CourseLesson[];
}

export interface Review {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  student: { id: string; name: string; avatar: string | null } | null;
}

export interface CourseDetail {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  category: CategorySummary | null;
  subcategory: string;
  level: CourseLevel;
  language: string;
  tags: string[];
  requirements: string[];
  outcomes: string[];
  price: number;
  isFree: boolean;
  thumbnail: string | null;
  promoVideoUrl: string | null;
  instructor: InstructorSummary | null;
  status: CourseStatus;
  isApproved: boolean;
  isFeatured: boolean;
  averageRating: number;
  ratingCount: number;
  enrollmentCount: number;
  totalLessons: number;
  totalDuration: number;
  isEnrolled: boolean;
  myReview: Review | null;
  isOwner: boolean;
  canAccessFull: boolean;
  modules: CourseModule[];
}

export interface EnrollmentCourseSummary {
  id: string;
  title: string;
  slug: string;
  thumbnail: string | null;
  level: CourseLevel;
  language: string;
  price: number;
  isFree: boolean;
  averageRating: number;
  enrollmentCount: number;
  totalLessons: number;
  totalDuration: number;
  instructor: InstructorSummary | null;
}

export interface Enrollment {
  id: string;
  progressPercent: number;
  completedLessons: string[];
  lastLessonId: string | null;
  lastAccessedAt: string | null;
  enrolledAt?: string;
  course?: EnrollmentCourseSummary | string | null;
}

export interface WishlistItem {
  id: string;
  addedAt: string;
  course: CourseCardData | null;
}

export interface ContinueLearningItem {
  id: string;
  progressPercent: number;
  lastAccessedAt: string | null;
  course: {
    id: string;
    title: string;
    slug: string;
    thumbnail: string | null;
    level: CourseLevel;
    totalLessons: number;
    instructor: { id: string; name: string } | null;
  } | null;
}

export interface StudentDashboard {
  stats: {
    totalEnrolled: number;
    completed: number;
    inProgress: number;
    notStarted: number;
  };
  continueLearning: ContinueLearningItem[];
  recentlyViewed: ContinueLearningItem[];
  progressDistribution: { labels: string[]; data: number[] };
}

export interface RecentEnrollment {
  id: string;
  student: { id: string; name: string; avatar: string | null } | null;
  course: { id: string; title: string; slug: string } | null;
  enrolledAt: string;
}

export interface InstructorDashboard {
  stats: {
    totalCourses: number;
    publishedCourses: number;
    totalEnrollments: number;
    estimatedRevenue: number;
  };
  enrollmentsByCourse: { labels: string[]; data: number[] };
  courses: CourseListItem[];
  recentEnrollments: RecentEnrollment[];
}

export interface CourseFormData {
  title: string;
  category: string;
  subcategory: string;
  shortDescription: string;
  description: string;
  level: CourseLevel;
  language: string;
  price: number;
  isFree: boolean;
  thumbnail: string;
  promoVideoUrl: string;
  tags: string[];
  requirements: string[];
  outcomes: string[];
}

export interface LessonFormData {
  title: string;
  type: LessonType;
  duration: number;
  videoUrl: string;
  content: string;
  resourceUrl: string;
  isPreview: boolean;
}

export type OrderStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface OrderCourseSummary {
  id: string;
  title: string;
  slug: string;
  thumbnail: string | null;
  price: number;
  isFree: boolean;
}

export interface Order {
  id: string;
  amount: number;
  currency: string;
  status: OrderStatus;
  provider: string;
  couponCode: string | null;
  discountAmount: number;
  createdAt: string;
  course: OrderCourseSummary | null;
}

export interface CheckoutResult {
  checkoutUrl: string;
  orderId: string;
}

