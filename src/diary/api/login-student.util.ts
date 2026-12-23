import type { AuthStudent, UserData } from "./contracts/account.type";

export type StudentOption = {
  id: number;
  firstName: string;
  lastName: string;
  patronymic: string;
  group: string;
};

function validStudent(student: AuthStudent) {
  return Number.isSafeInteger(student?.id) && student.id > 0;
}

export function resolveLoginStudent(auth: UserData) {
  const tenant = auth?.tenants?.[auth.tenantName];
  const direct = tenant?.studentRole?.students;
  const directStudent = Array.isArray(direct) ? direct.find(validStudent) : undefined;
  const students = tenant?.parentRole?.students;
  let firstChild: AuthStudent | undefined;
  const options: StudentOption[] = [];
  if (!directStudent && Array.isArray(students)) {
    for (const student of students) {
      if (
        !validStudent(student) ||
        !student.firstName ||
        !student.lastName ||
        options.some((option) => option.id === student.id)
      )
        continue;
      firstChild ??= student;
      options.push({
        id: student.id,
        firstName: student.firstName,
        lastName: student.lastName,
        patronymic: student.middleName ?? "",
        group: student.groupName ?? "",
      });
    }
  }
  const student = directStudent ?? firstChild;
  if (!student) return;
  return {
    tenant,
    student,
    isParent: !directStudent,
    students: directStudent ? undefined : options,
  };
}
