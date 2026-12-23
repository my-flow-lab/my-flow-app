import type { Person } from "./base.type.ts";

export interface Organization {
  organizationType: string;
  name: string;
  shortName: string;
  abbreviation: string;
  legalStatus: "StateFinanced" | string;
  address: {
    region: string;
    settlement: string;
    mailAddress: string;
    kladr: string;
  };
  organizationDeptId: 1;
  phone: string;
  fax: string;
  email: string;
  site: string;
  directorName: string;
  directorPosition: string;
  studyUnitNumber: string;
  organizationStatus: string;
  isEntrepreneurOwned: boolean;
  entrepreneurName: string;
  organizationId: string;
  headOrganizationName: string;
  isSubdepartment: boolean;
  additionalName: string;
  type: string;
  legalAddress: string;
  actualAddress: string;
  bankingDetails: {
    okved: string;
    inn: string;
    kpp: string;
    ogrn: string;
    oktmo: string;
    okopth: string;
    okths: string;
    okpo: string;
    others: string;
    okogu: string;
    founderType: string;
    founders: string;
    okato: string;
  };
  administration: {
    eService: {
      isEnabled: true;
      cacheEnrolleeListTimeout: number;
      cacheSpecialtyListTimeout: number;
      cacheEnrolleeTimeout: number;
      useRestIntegration: true;
    };
    organizationId: string;
    attestation: {
      isEnabled: boolean;
    };
    factHours: {
      isEnabled: boolean;
    };
    vkChats: {
      communityId: string;
      communityToken: string;
    };
  };
}

export interface DashboardSubject {
  id: number;
  mark: number;
  name: string;
}

export interface Dashboard {
  subjects: Array<DashboardSubject>;
}

export type TenantName = string;

export interface AuthStudent extends Person {
  id: number;
  groupId: number;
  groupName: string;
}

export interface Tenants {
  [key: TenantName]: {
    firstName: string;
    isTrusted: boolean;
    lastName: string;
    middleName: string;
    studentRole?: {
      students: AuthStudent[];
      id: number;
      studentGroupId: number;
    };
    parentRole?: {
      id: number;
      children: Person[];
      students: AuthStudent[];
    };
    settings: {
      organization: Organization;
    };
  };
}

export interface UserData {
  installName: string;
  localNetwork: boolean;
  tenantName: TenantName;
  tenants: Tenants;
}

export interface AuthData {
  cookie: string;
  data: UserData;
}
