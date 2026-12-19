import React, { useState, useEffect } from "react";
import 'bootstrap/dist/css/bootstrap.min.css';
import "../styles/ResultCardComponent.css";
import type { NextRouter } from 'next/router';
// Using logo from public directory
const logo = '/logo.jpg';
import { supabase } from "../supabaseClient";
import approved from '../assets/approved.png';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useRouter } from 'next/router';
import { calculateMidtermGrade, determineGrade as determineGradeForClass, getClassLevelGroup, getScoreScheme, normalizeSubjectName, PRE_NURSERY_CHECKLIST, PRE_NURSERY_RATINGS, PRE_NURSERY_SCORE_SUBJECTS, isPreNurseryClass, normalizePreNurseryRating } from '../utils/subjectUtils';
import { isResultPublished } from '../utils/resultPublish';

interface Settings {
  id: number;
  key: string;
  session: string;
  nextTermBegins: string;
  term: string;
  nextTermFees: number;
  schoolOpened: number;
}

interface classList {
  id: number;
  key: string;
  studentName: string;
  studentClass: string;
  studentId: number;
  overall1st: overall | overall[] | null;
  overall2nd: overall | overall[] | null;
  overall3rd: overall | overall[] | null;
  term1Subjects: SubjectResult[] | null;
  term2Subjects: SubjectResult[] | null;
  term3Subjects: SubjectResult[] | null;
  publish_state?: Record<string, boolean>;
  archived_at?: string;
  archived_session?: string;
  token: string;
  uploadResult: boolean;
}

// Extending the classList interface to include additional optional data that can be passed via props
interface ExtendedStudentData extends classList {
  settings?: Settings[];
  classList?: classList[];
  payments?: any[];
  classFees?: any[];
  termlyFees?: any[];
  classStudents?: any[];
  attendance?: any[];
  preventTokenUpdate?: boolean;
}

interface SubjectResult {
  test?: string;
  project?: string;
  examination?: string;
  note?: string;
  homework?: string;
  ca1?: string;
  exam?: string;
  cbt?: string;
  grade?: string;
  total?: number;
  remark?: string;
  subjectName: string;
  midtermScore?: string | number;
  midtermGrade?: string;
  itemId?: string;
  rating?: string;
  ratingLabel?: string;
  section?: string;
  category?: string;
}

interface overall {
  overallGrade: string;
  overallTotal: number;
  overallRemark: string;
  overallPrincipalRemark?: string;
  daysPresent?: string;
  daysAbsent?: string;
  punctuality?: string;
  neatness?: string;
  honesty?: string;
  coOperation?: string;
  leadership?: string;
  helpingOthers?: string;
  emotionalStability?: string;
  health?: string;
  attentiveness?: string;
  attitudeToSchoolWork?: string;
  handWriting?: string;
  verbalFrequency?: string;
  games?: string;
  handlingTools?: string;
  drawingPainting?: string;
  musicalSkills?: string;
  debitAmount?: string;
}

const ResultCardComponent: React.FC<{ studentData?: ExtendedStudentData; passport?: any; selectedTerm?: string; resultType?: string; }> = ({ studentData: propStudentData, passport: propPassport, selectedTerm: propSelectedTerm, resultType: propResultType }) => {
  // Safely initialize router

  let router: NextRouter | undefined;
  let isRouterAvailable = false;

  try {
    router = useRouter();
    isRouterAvailable = !!(router && router.query);
  } catch (error) {
    console.warn('NextRouter not available in this context');
  }

  // For backwards compatibility with React Router, fallback to location.state if props aren't provided
  // const location = useLocation();
  // const { studentData, passport, selectedTerm } = location.state || {};

  // Use props if provided, otherwise try to get from router query
  // Added localStorage support to handle large data that causes HTTP 431 errors in URL
  const [localStudentData, setLocalStudentData] = useState<ExtendedStudentData | undefined>(undefined);
  const [localPassport, setLocalPassport] = useState<any>(undefined);

  useEffect(() => {
    // Try to load from localStorage if available
    if (typeof window !== 'undefined') {
      try {
        const storedResultData = localStorage.getItem('studentResultData');
        if (storedResultData) {
          setLocalStudentData(JSON.parse(storedResultData));
        }

        const storedPassportData = localStorage.getItem('studentPassportData');
        if (storedPassportData) {
          setLocalPassport(JSON.parse(storedPassportData));
        }
      } catch (e) {
        console.error('Error loading data from localStorage:', e);
      }
    }
  }, []);

  const studentData = propStudentData ||
    (isRouterAvailable && router?.query?.studentData ? JSON.parse(decodeURIComponent(router.query.studentData as string)) : undefined) ||
    localStudentData;

  const passport = propPassport ||
    (isRouterAvailable && router?.query?.passport ? JSON.parse(decodeURIComponent(router.query.passport as string)) : undefined) ||
    localPassport;

  const selectedTerm = propSelectedTerm || (isRouterAvailable ? router?.query?.selectedTerm as string | undefined : undefined);
  const resultType = propResultType || (isRouterAvailable ? router?.query?.resultType as string | undefined : undefined);

  // Log the received data for debugging
  console.log('Received data in ResultCardComponent:', {
    propStudentData,
    propPassport,
    propSelectedTerm,
    routerQuery: router?.query,
    studentData,
    passport,
    selectedTerm,
    resultType,
    isRouterAvailable
  });
  const [settings, setSettings] = useState<Settings[]>(propStudentData?.settings || []);
  const setting = settings[0];
  const [studentList, setStudentList] = useState<classList[]>(propStudentData?.classList || []);
  const [payments, setPayments] = useState<any[]>(propStudentData?.payments || []);
  const [classFees, setClassFees] = useState<any[]>(propStudentData?.classFees || []);
  const [termlyFees, setTermlyFees] = useState<any[]>(propStudentData?.termlyFees || []);
  const [classStudents, setClassStudents] = useState<any[]>(propStudentData?.classStudents || []);
  const [attendance, setAttendance] = useState<any[]>(propStudentData?.attendance || []);
  const [classDataLoading, setClassDataLoading] = useState(false);
  // Using router when available, fallback to window.location for Next.js compatibility
  const navigate = (path: string) => {
    if (isRouterAvailable && router) {
      router.push(path);
    } else {
      window.location.href = path;
    }
  };

  const isMidterm = resultType === 'midterm' || selectedTerm?.toLowerCase().includes("midterm") || selectedTerm?.toLowerCase().includes("mid-term");
  const isArchivedResult = !!studentData?.archived_at;
  const studentId = studentData?.studentId != null ? String(studentData.studentId) : "";

  const normalizeClass = (value?: string) => String(value || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  const normalizeTerm = (value?: string) => String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
  const asOverall = (value: overall | overall[] | null | undefined): overall | null => {
    if (Array.isArray(value)) return value[0] || null;
    return value && typeof value === "object" ? value : null;
  };
  const asSubjects = (value: SubjectResult[] | null | undefined): SubjectResult[] =>
    Array.isArray(value) ? value : [];
  const hasValue = (value: unknown) => value !== null && value !== undefined && String(value).trim() !== "";
  const numberValue = (value: unknown) => {
    if (!hasValue(value)) return 0;
    const parsed = Number(String(value).replace(/,/g, "").trim());
    return Number.isFinite(parsed) ? parsed : 0;
  };
  const paymentDescriptionKey = (value?: string) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const displayValue = (value: unknown, fallback = "-") => hasValue(value) ? String(value) : fallback;
  const money = (value: number) => `₦${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const studentNameKey = (value?: string) => String(value || "").trim().toLowerCase().replace(/\s+/g, " ");

  const termColumns = (term?: string) => {
    const normalized = normalizeTerm(term);
    if (normalized.includes("1st")) return { subjects: "term1Subjects" as const, overall: "overall1st" as const };
    if (normalized.includes("2nd")) return { subjects: "term2Subjects" as const, overall: "overall2nd" as const };
    if (normalized.includes("3rd")) return { subjects: "term3Subjects" as const, overall: "overall3rd" as const };
    return { subjects: "term1Subjects" as const, overall: "overall1st" as const };
  };
  const currentTermColumns = termColumns(selectedTerm);

  const getOverallScore = () => asOverall(studentData?.[currentTermColumns.overall]);

  const overallScore = getOverallScore(); // Get the relevant overall score

  const resultScore = (): SubjectResult[] => asSubjects(studentData?.[currentTermColumns.subjects]);

  const determineGrade = (score: number) =>
    determineGradeForClass(score, studentData?.studentClass || "");
  const getMidtermGrade = (score: number) =>
    calculateMidtermGrade(score, studentData?.studentClass || "");

  const isNurseryClass = !getScoreScheme(studentData?.studentClass || "").hasCA;
  const isPreNursery = isPreNurseryClass(studentData?.studentClass || "");

  // A stored subject entry counts only when it actually carries a score for
  // the result being viewed. Result entry saves every subject on the class
  // list, so subjects the pupil does not offer arrive with blank score fields
  // (and sometimes a default "0" placeholder). Those entries must not appear
  // on the card or be counted in the average/grade.
  const hasScoreNumber = (value: unknown) =>
    hasValue(value) && Number.isFinite(Number(String(value).replace(/,/g, "").trim()));
  const midtermScoreValue = (result: SubjectResult) =>
    hasValue(result.midtermScore) ? result.midtermScore : result.test;
  const subjectHasScore = (result: SubjectResult): boolean => {
    if (isPreNursery) {
      // Pre-Nursery stores checklist ratings rather than numeric scores.
      return true;
    }
    if (isMidterm) {
      return hasScoreNumber(result.midtermScore) || hasScoreNumber(result.test);
    }
    if (isNurseryClass) {
      // Nursery prints only the 100-mark examination; ignore the saved "0"
      // placeholder in the unused CA/test column.
      return hasScoreNumber(result.examination) || hasScoreNumber(result.exam) || hasScoreNumber(result.cbt)
        || (hasScoreNumber(result.total) && numberValue(result.total) > 0);
    }
    const hasComponent = [result.test, result.note, result.ca1, result.midtermScore,
      result.examination, result.exam, result.cbt].some(hasScoreNumber);
    if (hasComponent) {
      // A midterm-only record stores examination "0" on every untouched subject.
      const onlyPlaceholderExamZero = numberValue(result.examination) === 0
        && !hasScoreNumber(result.test) && !hasScoreNumber(result.note) && !hasScoreNumber(result.ca1)
        && !hasScoreNumber(result.midtermScore) && !hasScoreNumber(result.exam) && !hasScoreNumber(result.cbt);
      return !onlyPlaceholderExamZero;
    }
    return (hasScoreNumber(result.total) && numberValue(result.total) > 0) || hasValue(result.rating);
  };

  const termResult = resultScore().filter(subjectHasScore);

  const normalizedTermResult: SubjectResult[] = (() => {
    const subjectMap = new Map<string, SubjectResult>();
    termResult.forEach((result) => {
      const canonicalName = normalizeSubjectName(result.subjectName, studentData?.studentClass) || result.subjectName;
      if (!subjectMap.has(canonicalName)) {
        subjectMap.set(canonicalName, { ...result, subjectName: canonicalName });
      }
    });
    return Array.from(subjectMap.values());
  })();

  const midtermTotal = isMidterm
    && normalizedTermResult.length > 0
    ? normalizedTermResult.reduce((sum, result) => {
      return sum + numberValue(midtermScoreValue(result));
    }, 0)
    : 0;
  const preNurseryChecklist = PRE_NURSERY_CHECKLIST as Array<{
    title: string;
    sections: Array<{ title: string; items: Array<{ id: string; label: string; sub?: boolean }> }>;
  }>;
  const preNurseryRatings = PRE_NURSERY_RATINGS as Array<{ code: string; label: string }>;
  const preNurseryRatingFor = (item: { id: string; label: string }) => {
    const entries = termResult || [];
    const match = entries.find((entry) =>
      (entry.itemId && entry.itemId === item.id) ||
      String(entry.subjectName || '').trim().toLowerCase() === item.label.toLowerCase()
    );
    return normalizePreNurseryRating(match?.rating ?? match?.grade ?? match?.remark ?? match?.ratingLabel);
  };
  const subjectTotal = (result: SubjectResult) => {
    if (isMidterm) return numberValue(midtermScoreValue(result));
    // Nursery prints one 100-mark examination, so the total is that column.
    if (isNurseryClass) {
      const nurseryExam = result.examination ?? result.exam ?? result.cbt;
      if (hasValue(nurseryExam)) return numberValue(nurseryExam);
      return hasValue(result.total) ? numberValue(result.total) : 0;
    }
    // The printed total must match the printed columns (CA + Midterm + Exam).
    // Stored totals are only a fallback for legacy rows with no components left.
    const hasComponent = [result.test, result.note, result.ca1, result.midtermScore,
      result.examination, result.exam, result.cbt].some(hasValue);
    const componentTotal = numberValue(result.test ?? result.note ?? result.ca1)
      + numberValue(result.midtermScore ?? 0)
      + numberValue(result.examination ?? result.exam ?? result.cbt);
    if (hasComponent) return componentTotal;
    return hasValue(result.total) ? numberValue(result.total) : componentTotal;
  };
  const preNurseryScoreResults: SubjectResult[] = isPreNursery
    ? PRE_NURSERY_SCORE_SUBJECTS
        .map((subjectName) => normalizedTermResult.find((result) => result.subjectName === subjectName))
        .filter((result): result is SubjectResult => {
          if (!result) return false;
          const examValue = result.examination ?? result.exam ?? result.cbt;
          return hasValue(examValue) || (hasScoreNumber(result.total) && numberValue(result.total) > 0);
        })
    : [];
  const preNurseryScoreTotal = preNurseryScoreResults.reduce((sum, result) => sum + subjectTotal(result), 0);
  const preNurseryScoreAverage = preNurseryScoreResults.length > 0 ? preNurseryScoreTotal / preNurseryScoreResults.length : 0;
  const preNurseryScoreGrade = preNurseryScoreResults.length > 0 ? determineGrade(preNurseryScoreAverage) : "-";
  const subjectGrade = (result: SubjectResult) => {
    const total = subjectTotal(result);
    return isMidterm ? getMidtermGrade(total) : determineGrade(total);
  };
  const getScoreTotal = (student: classList) => asSubjects(student[currentTermColumns.subjects])
    .filter(subjectHasScore)
    .reduce((sum, result) => sum + subjectTotal(result), 0);
  const getStoredTotal = (student: classList) => {
    const stored = asOverall(student[currentTermColumns.overall])?.overallTotal;
    const calculatedTotal = getScoreTotal(student);
    // Prefer the sum of the components shown on the card; fall back to the
    // stored overall only when there is nothing to add up (legacy row).
    if (calculatedTotal > 0) return calculatedTotal;
    return hasValue(stored) ? numberValue(stored) : calculatedTotal;
  };
  const subjectCount = normalizedTermResult.length;
  const resultTotal = isPreNursery ? 0 : isMidterm ? midtermTotal : getStoredTotal(studentData || ({} as classList));
  const resultAverage = subjectCount > 0 ? resultTotal / subjectCount : 0;
  const resultGrade = isPreNursery ? "-" : isMidterm ? getMidtermGrade(resultAverage) : determineGrade(resultAverage);
  const formTeacherRemark = displayValue(overallScore?.overallRemark);
  const principalRemark = displayValue(overallScore?.overallPrincipalRemark);

  const formatSubjectName = (name: string) => {
    const canonical = normalizeSubjectName(name, studentData?.studentClass) || name;
    if (canonical === 'Information & Communication Technology') {
      return 'ICT';
    }
    if (canonical === 'Christian Religious Knowledge') {
      return 'C R S';
    }
    return canonical;
  };


  // Per-term publish gate. When no term is in context (e.g. the admin card
  // preview passes data directly), fall back to the legacy whole-row flag so
  // those previews never regress; otherwise only the published term+type opens.
  const uploadResult = selectedTerm
    ? isResultPublished(studentData || {}, selectedTerm, resultType || "general")
    : studentData?.uploadResult;

  // Function to fetch the settings table
  const fetchSettingsTable = async () => {
    try {
      // Query the 'settings' table
      const { data, error } = await supabase.from('spring_settings').select('*');

      // Handle errors if any occur
      if (error) {
        throw error;
      }

      // Update state with the fetched data
      setSettings(data || []);
    } catch (err: any) {
      console.error('Error fetching settings table:', err.message || err);
      setSettings([]); // Set empty array on error
    }
  };

  // The roster supplies the real class size. Results supply ranking scores only.
  const fetchClassData = async () => {
    if (!studentData?.studentClass || !selectedTerm) return;
    setClassDataLoading(true);
    try {
      const { data: roster, error: rosterError } = await supabase
        .from('spring_student')
        .select('id, name, class');
      if (rosterError) throw rosterError;
      const classKey = normalizeClass(studentData.studentClass);
      const classmates = (roster || []).filter((student) => normalizeClass(student.class) === classKey)
        .sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
      const classIds = classmates.map((student) => String(student.id)).filter(Boolean);
      const names = classmates.map((student) => student.name).filter(Boolean);
      const table = studentData.archived_at ? 'spring_result_history' : 'spring_result';

      let resultQuery = supabase
        .from(table)
        .select('id, studentId, studentName, studentClass, term1Subjects, term2Subjects, term3Subjects, overall1st, overall2nd, overall3rd')
        .order('id', { ascending: false });
      if (studentData.archived_at) {
        resultQuery = resultQuery.eq('archived_session', studentData.archived_session || '');
      }
      const [resultsResponse, attendanceResponse] = await Promise.all([
        resultQuery,
        classIds.length > 0
          ? supabase.from('spring_attendance').select('student_id, student_name, class, date, session, term, status').in('student_id', classIds)
          : Promise.resolve({ data: [], error: null }),
      ]);
      if (resultsResponse.error) throw resultsResponse.error;
      if (attendanceResponse.error) {
        console.warn('Attendance unavailable for result card:', attendanceResponse.error.message || attendanceResponse.error);
      }

      const classKeySet = new Set(classIds);
      const classNameSet = new Set(names.map(studentNameKey));
      const classResults = (resultsResponse.data || []).filter((result) =>
        classKeySet.has(String(result.studentId)) || classNameSet.has(studentNameKey(result.studentName))
      );
      const currentResults = new Map<string, any>();
      classResults.slice().reverse().forEach((result) => {
        const key = String(result.studentId || studentNameKey(result.studentName));
        currentResults.set(key, result);
      });
      const studentsWithResults = classmates.map((student) => ({
        ...student,
        studentId: student.id,
        studentName: student.name,
        studentClass: student.class,
        ...(currentResults.get(String(student.id)) || currentResults.get(studentNameKey(student.name)) || {}),
      }));
      const studentAttendance = (attendanceResponse.error ? [] : attendanceResponse.data || []).filter((record) =>
        classKeySet.has(String(record.student_id)) || classNameSet.has(studentNameKey(record.student_name))
      );

      setClassStudents(classmates);
      setStudentList(studentsWithResults);
      setAttendance(studentAttendance);
    } catch (err: any) {
      console.error('Error fetching class result data:', err.message || err);
      setClassStudents([]);
      setStudentList([]);
      setAttendance([]);
    } finally {
      setClassDataLoading(false);
    }
  };

  const classFee = async () => {
    try {
      const { data: classFeesData, error: classFeesError } = await supabase
        .from('spring_class_specific_fees')
        .select('*');
      if (classFeesError) throw classFeesError;
      setClassFees(classFeesData || []); // Update state with the fetched data
    } catch (err: any) {
      console.error('Error fetching class fees data:', err.message || err);
      setClassFees([]); // Set empty array on error
    }
  };

  const fetchTermlyFees = async () => {
    try {
      const { data, error } = await supabase.from('spring_classfees').select('*');
      if (error) throw error;
      setTermlyFees(data || []);
    } catch (err: any) {
      console.error('Error fetching termly fees:', err.message || err);
      setTermlyFees([]);
    }
  };

  useEffect(() => {
    const fetchPaymentData = async () => {
      // Skip if required data is not available
      if (!studentData?.studentName || !selectedTerm) {
        return;
      }

      try {
        // Older payments were entered with title case while result terms are lower
        // case. Read the child's ledger, then compare term labels case-insensitively.
        const { data: paymentsData, error: paymentsError } = await supabase
          .from('spring_paymentsinfo')
          .select('*')
          .ilike('name', studentData.studentName.trim());
        if (paymentsError) throw paymentsError;
        const childPayments = (paymentsData || []).filter((payment) => {
          const paymentStudentId = payment.studentid == null ? "" : String(payment.studentid).trim();
          if (studentId && paymentStudentId) return paymentStudentId === studentId;
          if (studentNameKey(payment.name) !== studentNameKey(studentData.studentName)) return false;
          return !payment.class || normalizeClass(payment.class) === normalizeClass(studentData.studentClass);
        });
        setPayments(childPayments);
      } catch (err: any) {
        console.error('Error fetching payment data:', err.message || err);
        setPayments([]);
      }
    };

    fetchPaymentData();
  }, [studentData?.studentId, studentData?.studentName, selectedTerm, propStudentData?.payments]);

  useEffect(() => {
    // Only fetch additional data if it's not already provided in props
    // If student data is passed with additional data, don't make unnecessary API calls
    if (!propStudentData?.settings || propStudentData.settings.length === 0) {
      fetchSettingsTable();
    }

    if (studentData?.studentClass && selectedTerm) {
      fetchClassData();
    }
    if (!propStudentData?.termlyFees) fetchTermlyFees();
    if (!propStudentData?.classFees) classFee();
  }, [studentData?.studentClass, studentData?.archived_session, selectedTerm, propStudentData?.termlyFees, propStudentData?.classFees]);

  const currentStudent = studentId
    ? classStudents.find((student) => String(student.id) === studentId)
    : classStudents.find((student) => studentNameKey(student.name) === studentNameKey(studentData?.studentName));
  const classSize = classStudents.length || (propStudentData?.classList?.length || (classDataLoading ? "..." : "-"));
  const currentAttendance = attendance.filter((record) => {
    if (studentId && record.student_id != null) return String(record.student_id) === studentId;
    return studentNameKey(record.student_name) === studentNameKey(studentData?.studentName);
  });
  const currentSession = String(setting?.session || "").trim().toLowerCase();
  const termAttendance = currentAttendance.filter((record) => {
    const sameSession = !currentSession || !record.session || String(record.session).trim().toLowerCase() === currentSession;
    const sameTerm = normalizeTerm(record.term) === normalizeTerm(selectedTerm);
    return sameSession && sameTerm;
  });
  const presentDates = new Set(
    termAttendance
      .filter((record) => String(record.status || "present").trim().toLowerCase() !== "absent")
      .map((record) => record.date)
      .filter(Boolean)
  );
  const absentDates = new Set(
    termAttendance
      .filter((record) => String(record.status || "").trim().toLowerCase() === "absent")
      .map((record) => record.date)
      .filter(Boolean)
  );
  const storedDaysPresent = numberValue(overallScore?.daysPresent);
  const storedDaysAbsent = numberValue(overallScore?.daysAbsent);
  const openedDays = numberValue(setting?.schoolOpened);
  const daysPresent = storedDaysPresent > 0 || termAttendance.length === 0 || isArchivedResult
    ? storedDaysPresent
    : presentDates.size;
  const canDeriveDaysAbsent = !isArchivedResult && (termAttendance.length > 0 || storedDaysPresent > 0);
  const derivedDaysAbsent = canDeriveDaysAbsent
    ? (openedDays > 0 ? Math.max(openedDays - daysPresent, 0) : absentDates.size)
    : storedDaysAbsent;
  const daysAbsent = storedDaysAbsent > 0 ? storedDaysAbsent : derivedDaysAbsent;

  const currentTermPayments = payments.filter((payment) => normalizeTerm(payment.currentterm) === normalizeTerm(selectedTerm));
  const paidByDescription = new Map<string, number>();
  currentTermPayments.forEach((payment) => {
    const key = paymentDescriptionKey(payment.description);
    paidByDescription.set(key, (paidByDescription.get(key) || 0) + numberValue(payment.amountpaid));
  });

  const classFeeColumn = (className?: string) => {
    const key = normalizeClass(className);
    if (key.includes("creche")) return "creche";
    if (key.includes("prenursery1")) return "prenursery1";
    if (key.includes("prenursery2")) return "prenursery2";
    if (key.includes("prenursery")) return "prenursery";
    if (key.includes("nursery1")) return "nursery1";
    if (key.includes("nursery2")) return "nursery2";
    if (key.includes("nursery3")) return "nursery2";
    if (key.includes("nursery")) return "nursery1";
    const year = key.match(/year(\d+)/);
    return year ? `year${year[1]}` : "";
  };
  const readFee = (fee: any, keys: string[]) => {
    for (const key of keys) {
      if (hasValue(fee?.[key])) return numberValue(fee[key]);
    }
    return 0;
  };
  const classKey = normalizeClass(currentStudent?.class || studentData?.studentClass);
  const feeSheet = termlyFees.find((fee) => !fee.classname || normalizeClass(fee.classname) === classKey) || termlyFees[0] || {};
  const feeColumn = classFeeColumn(currentStudent?.class || studentData?.studentClass);
  const isSecondaryClass = /year[789]/.test(classKey);
  const feeItems: Array<{ key: string; label: string; amount: number; paymentDescriptions: string[] }> = [
    { key: "schoolfees", label: "School Fees", amount: numberValue(feeSheet[feeColumn]), paymentDescriptions: ["School Fees"] },
    { key: "clubfee", label: "Club Fee", amount: readFee(feeSheet, ["clubFee", "clubfee"]), paymentDescriptions: ["Club Fee"] },
    { key: "tuitionfee", label: "Tuition Fee", amount: readFee(feeSheet, ["tuitionFee", "tuitionfee"]), paymentDescriptions: ["Tuition Fee"] },
    { key: "learningresources", label: "Learning Resources", amount: readFee(feeSheet, ["learningResources", "learningresources"]), paymentDescriptions: ["Learning Resources"] },
    { key: "lessonfee", label: "Lesson Fee", amount: readFee(feeSheet, ["lessonFee", "lessonfee"]), paymentDescriptions: ["Lesson Fee"] },
    { key: "afterschoolcare", label: "After School Care", amount: readFee(feeSheet, ["afterSchoolCare", "afterschoolcare"]), paymentDescriptions: ["After School Care"] },
    { key: "busfee", label: "Bus Fee", amount: readFee(feeSheet, ["busFee", "busfee"]), paymentDescriptions: ["Bus Fee"] },
    { key: "admissionform", label: "Admission Form", amount: readFee(feeSheet, ["admissionForm", "admissionform"]), paymentDescriptions: ["Admission Form"] },
    { key: "excursionfee", label: "Excursion Fee", amount: readFee(feeSheet, ["excursionfees"]), paymentDescriptions: ["Excursion Fee", "Excursion Fees"] },
    { key: "partyfee", label: "Party Fee", amount: readFee(feeSheet, ["partyfee"]), paymentDescriptions: ["Party Fee"] },
  ];

  if (classKey.includes("prenursery1") || classKey.includes("prenursery2")) {
    const preNursery = classKey.includes("prenursery1") ? "1" : "2";
    feeItems.push({
      key: `prenursery${preNursery}uniform`,
      label: `Pre-Nursery ${preNursery} Uniform`,
      amount: readFee(feeSheet, [`prenursery${preNursery}uniform`]),
      paymentDescriptions: ["Nursery Uniform", `PreNursery${preNursery} Uniform`, `Pre-Nursery ${preNursery} Uniform`],
    });
  } else if (classKey.includes("nursery")) {
    feeItems.push({
      key: "nurseryuniform",
      label: "Nursery Uniform",
      amount: readFee(feeSheet, ["nurseryuniform"]),
      paymentDescriptions: ["Nursery Uniform"],
    });
  } else {
    feeItems.push({
      key: "yearuniform",
      label: isSecondaryClass ? "Secondary Uniform" : "Primary Uniform",
      amount: readFee(feeSheet, ["yearuniform"]),
      paymentDescriptions: isSecondaryClass ? ["Js Uniform", "Ss Uniform"] : ["Primary Uniform"],
    });
  }

  const textbookColumn = classKey.includes("prenursery1") ? "prenursery1textbook"
    : classKey.includes("prenursery2") ? "prenursery2textbook"
      : classKey.includes("nursery1") ? "nursery1textbook"
        : classKey.includes("nursery2") || classKey.includes("nursery3") ? "nursery2textbook"
          : classKey.includes("nursery") ? "nursery1textbook"
            : feeColumn ? `${feeColumn}textbook` : "";
  const textbookDescriptions = classKey.includes("prenursery1")
    ? ["PreNursery1 Textbook", "Nursery Textbook"]
    : classKey.includes("prenursery2")
      ? ["PreNursery2 Textbook", "Nursery Textbook"]
      : classKey.includes("nursery")
        ? ["Nursery Textbook"]
        : isSecondaryClass
          ? ["Js Textbook", "Ss Textbook"]
          : ["Primary Textbook"];
  feeItems.push({
    key: classKey.includes("prenursery") ? `${classKey}textbook` : classKey.includes("nursery") ? "nurserytextbook" : isSecondaryClass ? "sstextbook" : "primarytextbook",
    label: classKey.includes("prenursery1") ? "Pre-Nursery 1 Textbook" : classKey.includes("prenursery2") ? "Pre-Nursery 2 Textbook" : classKey.includes("nursery") ? "Nursery Textbook" : isSecondaryClass ? "Secondary Textbook" : "Primary Textbook",
    amount: readFee(feeSheet, [textbookColumn]),
    paymentDescriptions: textbookDescriptions,
  });

  const exerciseColumn = classKey.includes("prenursery1") ? "prenursery1exercisebook"
    : classKey.includes("prenursery2") ? "prenursery2exercisebook"
      : classKey.includes("nursery") ? "nurseryexercisebook"
        : feeColumn && /year[6789]/.test(classKey) ? `${feeColumn}exercisebook`
          : "yearexercisebook";
  feeItems.push({
    key: classKey.includes("prenursery") ? `${classKey}exercisebook` : classKey.includes("nursery") ? "nurseryexercisebook" : isSecondaryClass ? "secondaryexercisebook" : "primaryexercisebook",
    label: classKey.includes("prenursery1") ? "Pre-Nursery 1 Exercise Book" : classKey.includes("prenursery2") ? "Pre-Nursery 2 Exercise Book" : classKey.includes("nursery") ? "Nursery Exercise Book" : isSecondaryClass ? "Secondary Exercise Book" : "Primary Exercise Book",
    amount: readFee(feeSheet, [exerciseColumn]),
    paymentDescriptions: classKey.includes("prenursery") ? ["Nursery Exercise Book"] : classKey.includes("nursery") ? ["Nursery Exercise Book"] : isSecondaryClass ? ["Secondary Exercise Book"] : ["Primary Exercise Book"],
  });

  const debitItems = feeItems
    .map((item) => {
      const paymentKeys = new Set(item.paymentDescriptions.map(paymentDescriptionKey));
      const paid = Array.from(paymentKeys).reduce((sum, key) => sum + (paidByDescription.get(key) || 0), 0);
      return { ...item, paid, balance: Math.max(item.amount - paid, 0) };
    })
    .filter((item) => item.balance > 0);
  const debitAmount = debitItems.reduce((sum, item) => sum + item.balance, 0);
  const classSpecificFee = classFees.find((fee) => normalizeClass(fee.class_name) === normalizeClass(currentStudent?.class || studentData?.studentClass));
  const nextTermSchoolFees = numberValue(classSpecificFee?.next_term_fees ?? setting?.nextTermFees);

  const classLevelGroup = getClassLevelGroup(studentData?.studentClass || "");

  // Colour a grade using the bands of the pupil's own level.
  const getColorForGrade = (grade: string) => {
    if (grade === "A+" || grade === "A") return "good-grade";
    if (grade === "B+" || grade === "B" || grade === "C+") return "average-grade";
    if (grade === "C" || grade === "D" || grade === "E") return "low-grade";
    return ""; // default
  };

  // Score Range and Grade Meaning table, using the pupil's level.
  const renderGradingTable = () => {
    const nursery = classLevelGroup === "nursery";
    const secondary = classLevelGroup === "secondary";

    const bands: Array<[string, string, string]> = nursery
      ? (isMidterm
          ? [["16-20", "A", "Excellent"], ["14-15", "B+", "Very Good"], ["12-13", "B", "Good"], ["10-11", "C", "Fair"], ["8-9", "D", "Weak"], ["0-7", "E", "Failed"]]
          : [["80-100", "A", "Excellent"], ["70-79", "B+", "Very Good"], ["60-69", "B", "Good"], ["50-59", "C", "Fair"], ["40-49", "D", "Weak"], ["0-39", "E", "Failed"]])
      : secondary
        ? (isMidterm
            ? [["96-100%", "A+", "Excellent"], ["86-95%", "A", "Very Good"], ["80-85%", "B+", "Good"], ["70-79%", "B", "Satisfactory"], ["66-69%", "C+", "Fair"], ["56-65%", "C", "Average"], ["46-55%", "D", "Below Average"], ["0-45%", "E", "Poor"]]
            : [["96-100", "A+", "Excellent"], ["86-95", "A", "Very Good"], ["80-85", "B+", "Good"], ["70-79", "B", "Satisfactory"], ["66-69", "C+", "Fair"], ["56-65", "C", "Average"], ["46-55", "D", "Below Average"], ["0-45", "E", "Poor"]])
        : (isMidterm
            ? [["16-20", "A", "Excellent"], ["14-15", "B+", "Very Good"], ["12-13", "B", "Good"], ["10-11", "C", "Fair"], ["8-9", "D", "Weak"], ["0-7", "E", "Failed"]]
            : [["80-100", "A", "Excellent"], ["70-79", "B+", "Very Good"], ["60-69", "B", "Good"], ["50-59", "C", "Fair"], ["40-49", "D", "Weak"], ["0-39", "E", "Failed"]]);

    return (
      <table className="table table-bordered table-sm redesigned-table">
        <thead className="table-light">
          <tr>
            <th>{isMidterm && secondary ? "Score Range (%)" : "Score Range"}</th>
            <th>Grade</th>
            <th>Description</th>
          </tr>
        </thead>
        <tbody>
          {bands.map(([range, grade, description]) => (
            <tr key={grade}>
              <td>{range}</td>
              <td>{grade}</td>
              <td>{description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  // Rank against every enrolled classmate. Pupils without a published result
  // still count in class size; a missing result contributes zero for ranking.
  const calculatePositionUsingSubjectScores = () => {
    if (isArchivedResult || !studentId || studentList.length === 0 || classDataLoading) return null;
    const sortedStudents = studentList.slice().sort((a, b) => getStoredTotal(b) - getStoredTotal(a));
    let currentPosition = 1;
    let previousScore: number | null = null;
    const positioned = sortedStudents.map((student, index) => {
      const score = getStoredTotal(student);
      if (score !== previousScore) currentPosition = index + 1;
      previousScore = score;
      return { ...student, position: currentPosition };
    });
    const position = positioned.find((student) => String(student.studentId) === studentId)?.position;
    return position ? `${position}${getOrdinalSuffix(position)}` : null;
  };

  // Helper function to generate ordinal suffix (e.g., 1st, 2nd, 3rd)
  const getOrdinalSuffix = (num: number) => {
    const j = num % 10, k = num % 100;
    if (j === 1 && k !== 11) return "st";
    if (j === 2 && k !== 12) return "nd";
    if (j === 3 && k !== 13) return "rd";
    return "th";
  };

  // const positionInClass = calculatePosition(); // Unused variable

  const getColorForScore = (score: number) => {
    if (score >= 20) return "good-score"; // Blue for good scores
    if (score >= 10) return "average-score"; // Orange for average scores
    return "low-score"; // Red for low scores
  };

  // const getColorForCBT = (score: number) => {
  //   if (score >= 15) return "good-score"; // Blue for good scores
  //   if (score >= 10) return "average-score"; // Orange for average scores
  //   return "low-score"; // Red for low scores
  // };

  const imgUrl = 'https://btnatydmfunhwgoeguus.supabase.co/storage/v1/object/public/passport/';

  useEffect(() => {
    const updateTokenCount = async () => {
      // Token budget now lives on spring_student (single source of truth).
      // Consume one view from the student's shared count, keyed by studentId.
      // Guard on preventTokenUpdate so admin previews don't consume tokens.
      if (studentData?.tokenCount !== undefined && studentData?.studentId && (!propStudentData || !propStudentData.preventTokenUpdate)) {
        const newTokenCount = studentData.tokenCount === 0 ? 0 : studentData.tokenCount - 1;
        toast.warn('Token remains ' + newTokenCount + ' Usage');

        // Decrement the student's budget in the database
        const { error } = await supabase
          .from('spring_student')
          .update({ tokenCount: newTokenCount })
          .eq('id', studentData.studentId);

        if (error) {
          console.error('Error updating token count:', error);
        }
      }
    };

    updateTokenCount();
  }, [studentData, propStudentData]);

  if (studentData?.tokenCount <= 0 && !propStudentData?.preventTokenUpdate) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', height: '100vh', backgroundColor: '#f8f9fa', boxShadow: '0 4px 8px rgba(0, 0, 0, 0.1)' }}>
        <h2 style={{ color: '#dc3545', marginBottom: '20px', textShadow: '2px 1px 4px rgba(0, 0, 0, 0.4)' }}>Token has been exhausted</h2>
        <p style={{ marginBottom: '20px', textShadow: '0 4px 8px rgba(0, 0, 0, 0.1)' }}>Request for a new token to view the result.</p>
        <button onClick={() => navigate('/')} className="btn btn-primary" style={{ textShadow: '0 4px 8px rgba(0, 0, 0, 0.1)' }}>Back to Home</button>
      </div>
    );
  }

  const handlePrint = () => {
    window.print();
  };

  const getSchoolName = () => {
    const className = studentData?.studentClass || "";
    const upperClass = className.toUpperCase();
    const yearMatch = upperClass.match(/YEAR\s*(\d+)/);
    if (yearMatch && parseInt(yearMatch[1], 10) >= 7) {
      return "Spring High School";
    }
    return "Spring Montessori School";
  };

  return (
    uploadResult ? (
      <div className="container-fluid" style={{ fontSize: '10px', lineHeight: '1.1' }}>
        {/* Header Section */}
        <header className="row row-cols-auto mb-3" style={{ justifyContent: 'center', alignItems: 'center' }}>
          <div className="col-sm-2 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={typeof logo === 'string' ? logo : '/logo.jpg'}
              alt="School Logo"
              className="img-fluid"
              style={{ width: '50px', height: '50px' }}
            />
          </div>
          <div className="col-md-8 text-center school-info">
            <h6 className="text-uppercase fw-bold text-primary">{getSchoolName()}</h6>
            {/* <p className="mb-1 text-danger text-uppercase"><strong>Motto: Diligence and Excellence</strong></p> */}
            <p className="mb-1"><strong>Address: </strong>20 Mezu Lane, off St. Mulumba Catholic Church, along Akachi road, off Wetheral road, Owerri, Imo State.</p>
            <p className="mb-0"><strong>Phone No: </strong>SPRING_PHONE_PLACEHOLDER | <strong>Email: </strong><a href="mailto:springmontessorischool@gmail.com">springmontessorischool@gmail.com</a></p>
          </div>
          <div className="col-md-2 text-end">
            {(() => {
              console.log('Passport data for image display:', { passport, hasPassport: passport && passport.passport, imgUrl });
              return passport && passport.passport ? (
                <img
                  src={imgUrl + passport.passport}
                  alt="Student Passport"
                  className="img-fluid rounded-circle border"
                  style={{ width: '50px', height: '50px' }}
                  onError={(e) => {
                    console.error('Failed to load passport image:', imgUrl + passport.passport);
                    e.currentTarget.style.display = 'none';
                  }}
                />
              ) : (
                <div className="d-flex align-items-center justify-content-center" style={{ width: '50px', height: '50px', backgroundColor: '#e9ecef', borderRadius: '50%' }}>
                  <span>No Image</span>
                </div>
              );
            })()}
          </div>
        </header>
        <ToastContainer />
        {/* Student Info Section */}
        <section className="compact-section">
          <table className="compact-table">
            <tbody>
              <tr>
                <td>
                  <strong>Session: </strong>{setting?.session}
                </td>
                <td>
                  <strong>Term: </strong>{selectedTerm}
                </td>
                <td>
                  <strong>Result Pin: </strong>{studentData?.token}
                </td>
                <td>
                  <strong>Next Term Begins: </strong>{setting?.nextTermBegins}
                </td>
              </tr>
              <tr>
                <td style={{ color: 'green', lineHeight: '1.1' }}>
                  {studentData?.studentName}
                </td>
                <td>
                  <strong>Class: </strong>{studentData?.studentClass}
                </td>
                <td>
                  <strong>No. of Students in Class: </strong>{classSize}
                </td>
                {/* <td>
                  <strong>Position in Entire Class: </strong>{isArchivedResult ? "-" : `${calculatePositionUsingSubjectScores() || "-"} Position`}
                </td> */}
              </tr>
              <tr>
                <td>
                  <strong>Days School Opened: </strong>{setting?.schoolOpened}
                </td>
                <td>
                  <strong>Days Present: </strong>{daysPresent}
                </td>
                <td>
                  <strong>Days Absent: </strong>{daysAbsent}
                </td>
                <td style={{ color: 'green', fontWeight: 700 }}>
                  {isPreNursery ? (
                    <>
                      <strong style={{ paddingLeft: '5px', color: 'green', fontWeight: 700 }}>Assessment:</strong> Developmental Checklist
                      {preNurseryScoreResults.length > 0 && (
                        <>
                          {" · "}<strong style={{ paddingLeft: '5px', color: 'green', fontWeight: 700 }}>Subject Total:</strong> {preNurseryScoreTotal},
                          <strong style={{ paddingLeft: '5px', color: 'green', fontWeight: 700 }}>Average: </strong>{preNurseryScoreAverage.toFixed(2)},
                          <strong style={{ paddingLeft: '5px', color: 'green', fontWeight: 700 }}>Grade: </strong>{preNurseryScoreGrade}
                        </>
                      )}
                    </>
                  ) : (
                    <>
                      <strong style={{ paddingLeft: '5px', color: 'green', fontWeight: 700 }}>Total Score:</strong> {resultTotal},
                      <strong style={{ paddingLeft: '5px', color: 'green', fontWeight: 700 }}>Average: </strong>{resultAverage.toFixed(2)},
                      <strong style={{ paddingLeft: '5px', color: 'green', fontWeight: 700 }}>Grade: </strong>{resultGrade}
                    </>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* Academic Results & Other Sections */}
        <section className="result-section">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ flex: 1, textAlign: 'center' }}>
              <h3 className="title">{isPreNursery ? "Pre-Nursery Developmental Assessment" : "Academic Results"}</h3>
            </div>
            {/* Print Button */}
            <div className="print-button-container">
              <button
                onClick={handlePrint}
                className="btn btn-primary"
                style={{
                  backgroundColor: '#007bff',
                  borderColor: '#007bff',
                  padding: '8px 15px',
                  fontSize: '14px',
                  borderRadius: '5px',
                  cursor: 'pointer',
                  marginLeft: '10px'
                }}
              >
                Print Result
              </button>
            </div>
          </div>
          {isPreNursery ? (
            <table className="result-table prenursery-result-table">
              <thead>
                <tr>
                  <th>ASSESSMENT AREA</th>
                  {preNurseryRatings.map((rating) => (
                    <th key={rating.code} style={{ textAlign: 'center', whiteSpace: 'normal' }}>{rating.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preNurseryChecklist.map((category) => (
                  <React.Fragment key={category.title}>
                    <tr>
                      <td colSpan={1 + preNurseryRatings.length} style={{ background: '#eef2f7', fontWeight: 700, letterSpacing: '.02em' }}>{category.title}</td>
                    </tr>
                    {category.sections.map((section) => (
                      <React.Fragment key={section.title}>
                        {section.title.trim().toLowerCase() !== category.title.trim().toLowerCase() && (
                          <tr>
                            <td colSpan={1 + preNurseryRatings.length} style={{ background: '#f8fafc', fontWeight: 700, textTransform: 'uppercase' }}>{section.title}</td>
                          </tr>
                        )}
                        {section.items.map((item) => {
                          const rating = preNurseryRatingFor(item);
                          return (
                            <tr key={item.id}>
                              <td style={item.sub ? { paddingLeft: 24 } : undefined}>{item.sub ? `* ${item.label}` : item.label}</td>
                              {preNurseryRatings.map((option) => (
                                <td key={option.code} style={{ textAlign: 'center', fontWeight: 700 }}>
                                  {rating === option.code ? '✓' : ''}
                                </td>
                              ))}
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          ) : null}
          {isPreNursery && preNurseryScoreResults.length > 0 && (
            <>
              <h4 style={{ margin: '18px 0 8px', fontWeight: 700, letterSpacing: '.02em' }}>SUBJECT SCORES (100 MARKS EACH)</h4>
              <table className="result-table prenursery-score-table">
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Examination (100)</th>
                    <th>Total (100)</th>
                    <th>Grade</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {preNurseryScoreResults.map((result) => {
                    const total = subjectTotal(result);
                    const grade = determineGrade(total);
                    const exam = result.examination ?? result.exam ?? result.cbt;
                    return (
                      <tr key={result.subjectName}>
                        <td>{formatSubjectName(result.subjectName)}</td>
                        <td className={getColorForScore(numberValue(exam))}>{displayValue(exam)}</td>
                        <td className={getColorForScore(total)}>{total}</td>
                        <td className={getColorForGrade(grade)}>{grade}</td>
                        <td>{displayValue(result.remark)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="prenursery-score-summary" style={{ marginTop: 10, fontWeight: 700 }}>
                Subject Total: {preNurseryScoreTotal} &nbsp;|&nbsp; Average: {preNurseryScoreAverage.toFixed(2)} &nbsp;|&nbsp; Grade: {preNurseryScoreGrade}
              </p>
            </>
          )}
          {!isPreNursery && (
          <table className="result-table">
            <thead>
              <tr>
                <th>Subject</th>
                {isMidterm ? (
                  <>
                    <th>Midterm Test (20)</th>
                    <th>Grade</th>
                    <th>Remarks</th>
                  </>
                ) : (
                  <>
                    {!isNurseryClass && (
                      <>
                        <th>CA (20)</th>
                        <th>Midterm Test (20)</th>
                      </>
                    )}
                    <th>Examination ({isNurseryClass ? 100 : 60})</th>
                    <th>Total (100)</th>
                    <th>Grade</th>
                    <th>Remarks</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {normalizedTermResult && normalizedTermResult.length > 0 ? (
                normalizedTermResult.map((result) => (
                  <tr key={result.subjectName}>
                    <td>{formatSubjectName(result.subjectName)}</td>
                    {isMidterm ? (
                      <>
                        <td className={getColorForScore(numberValue(result.midtermScore ?? result.test))}>
                          {displayValue(result.midtermScore ?? result.test)}
                        </td>
                        <td className={getColorForGrade(subjectGrade(result))}>
                          {subjectGrade(result)}
                        </td>
                        <td>{displayValue(result.remark)}</td>
                      </>
                    ) : (
                      <>
                        {!isNurseryClass && (
                          <>
                            <td className={getColorForScore(numberValue(result.test ?? result.note ?? result.ca1))}>
                              {displayValue(result.test ?? result.note ?? result.ca1)}
                            </td>
                            <td className={getColorForScore(numberValue(result.midtermScore ?? 0))}>
                              {displayValue(result.midtermScore)}
                            </td>
                          </>
                        )}
                        <td className={getColorForScore(numberValue(result.examination ?? result.exam ?? result.cbt))}>
                          {displayValue(result.examination ?? result.exam ?? result.cbt)}
                        </td>
                        <td className={getColorForScore(subjectTotal(result))}>
                          {subjectTotal(result)}
                        </td>
                        <td className={getColorForGrade(subjectGrade(result))}>
                          {subjectGrade(result)}
                        </td>
                        <td>{displayValue(result.remark)}</td>
                      </>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={isMidterm ? 4 : (isNurseryClass ? 5 : 7)} className="text-center">
                    No results found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          )}
        </section>

        {/* Affective Traits, Psychomotor Skills, and Key Information */}
        {/* {!isMidterm && ( */}
        <>
          <section className="traits-skills-section">
            <div className="row">
              {/* Affective Traits */}
              <div className="col-sm-4 traits-card">
                <h5 className="text-center section-title">Affective Domain</h5>
                <table className="table table-bordered table-sm redesigned-table">
                  <thead className="table-light">
                    <tr>
                      <th>Trait</th>
                      <th>Rating</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td>Punctuality</td><td>{overallScore?.punctuality || '-'}</td></tr>
                    <tr><td>Neatness</td><td>{overallScore?.neatness || '-'}</td></tr>
                    <tr><td>Honesty</td><td>{overallScore?.honesty || '-'}</td></tr>
                    <tr><td>Co-operation</td><td>{overallScore?.coOperation || '-'}</td></tr>
                    <tr><td>Leadership</td><td>{overallScore?.leadership || '-'}</td></tr>
                    <tr><td>Helping Others</td><td>{overallScore?.helpingOthers || '-'}</td></tr>
                    <tr><td>Emotional Stability</td><td>{overallScore?.emotionalStability || '-'}</td></tr>
                    <tr><td>Health</td><td>{overallScore?.health || '-'}</td></tr>
                    <tr><td>Attentiveness</td><td>{overallScore?.attentiveness || '-'}</td></tr>
                    <tr><td>Attitude to School Work</td><td>{overallScore?.attitudeToSchoolWork || '-'}</td></tr>
                  </tbody>
                </table>
              </div>

              <div className="col traits-card">
                <div className="col-sm-12 ">
                  <h5 className="text-center section-title">Psychomotive Domain</h5>
                  <table className="table table-bordered table-sm redesigned-table">
                    <thead className="table-light">
                      <tr>
                        <th>Trait</th>
                        <th>Rating</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr><td>Hand Writing</td><td>{overallScore?.handWriting || '-'}</td></tr>
                      <tr><td>Verbal Frequency</td><td>{overallScore?.verbalFrequency || '-'}</td></tr>
                      <tr><td>Games</td><td>{overallScore?.games || '-'}</td></tr>
                      <tr><td>Handling Tools</td><td>{overallScore?.handlingTools || '-'}</td></tr>
                      <tr><td>Drawing/Painting</td><td>{overallScore?.drawingPainting || '-'}</td></tr>
                      <tr><td>Musical Skills</td><td>{overallScore?.musicalSkills || '-'}</td></tr>
                    </tbody>
                  </table>
                </div>
                <div className="col-sm-12">
                  {/* <h5 className="text-center section-title">Key and Meaning</h5> */}
                  <table className="table table-bordered table-sm redesigned-table">
                    <thead className="table-light">
                      <tr>
                        <th>KEY</th>
                        <th>MEANING</th>
                      </tr>
                    </thead>
                    <tbody className="key-meaning">
                      <tr>
                        <td>5</td>
                        <td>Maintains an excellent degree of observation</td>
                      </tr>
                      <tr>
                        <td>4</td>
                        <td>Maintains high level of observation trait</td>
                      </tr>
                      <tr>
                        <td>3</td>
                        <td>Acceptable level of observation trait</td>
                      </tr>
                      <tr>
                        <td>2</td>
                        <td>Shows minimal level of observation trait</td>
                      </tr>
                      <tr>
                        <td>1</td>
                        <td>Has no regard for observation trait</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Score Range and Grade Meaning in Table Format */}
              <div className="col-sm-4 traits-card align">
                <h5 className="text-center section-title">Score Range and Grade Meaning</h5>
                {(!isPreNursery || preNurseryScoreResults.length > 0) && renderGradingTable()}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={typeof approved === 'string' ? approved : approved.src || '/approved.png'} alt="approved" className="img-fluid" style={{ height: '90px', width: '120px' }} />
              </div>
            </div>
          </section>
          <section className='footer'>
            <div>
              <p><strong>Overall Teacher&apos;s Remark: </strong>{formTeacherRemark}</p>
              <p><strong>Head of School&apos;s Remark: </strong>{principalRemark}</p>
            </div>
            {!isMidterm && (
              <div>
                <p><strong>Next Term School Fees: </strong>{money(nextTermSchoolFees)}</p>
              </div>
            )}
          </section>
          {!isMidterm && !isArchivedResult && debitAmount > 0 && (
            <section className="result-debit-section">
              <h5 className="section-title">Outstanding School Payments</h5>
              <p className="mb-2"><strong>Total Debit Amount: </strong>{money(debitAmount)}</p>
              <table className="result-table result-debit-table">
                <thead>
                  <tr>
                    <th>Payment Item</th>
                    <th>Fee</th>
                    <th>Paid</th>
                    <th>Balance Owed</th>
                  </tr>
                </thead>
                <tbody>
                  {debitItems.map((item) => (
                    <tr key={item.key}>
                      <td>{item.label}</td>
                      <td>{money(item.amount)}</td>
                      <td>{money(item.paid)}</td>
                      <td>{money(item.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </>
        {/* )} */}


      </div>
    ) : (
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          backgroundColor: '#f0f2f5',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            width: '60%',
            padding: '40px',
            backgroundColor: 'var(--card-bg, #fff)',
            borderRadius: '10px',
            boxShadow: '0 4px 8px var(--shadow-color, rgba(0, 0, 0, 0.1))',
            textAlign: 'center',
          }}
        >
          <h1 style={{ marginBottom: '20px', color: '#333' }}>
            Results not ready yet
          </h1>
          <p style={{ marginBottom: '40px', color: 'red' }}>
            Communicate with school Administrator or check your login details
          </p>
          <button
            onClick={() => {
              navigate('/');
            }}
            className="btn btn-primary"
            style={{
              padding: '10px 20px',
              fontSize: '16px',
              borderRadius: '5px',
              boxShadow: '0 2px 4px rgba(0, 0, 0, 0.2)',
            }}
          >
            Back
          </button>
        </div>
      </div>
    )
  )
}
export default ResultCardComponent;
