import axios, { AxiosError } from 'axios';
import type { AxiosInstance } from 'axios';
import type {
  LoginResponse,
  User,
  PaginatedResponse,
  MembershipApplication,
  UpdateApplicationPayload,
  ApplicationDetailResponse,
  ApproveApplicationResponse,
  RejectApplicationResponse,
  ApplicantMessage,
  RegistrationFormData,
  SelfDeclarationFormData,
  ApiError,
  LogoutResponse,
  ApplicationStatus,
  Member,
  MembershipType,
  Payment,
  PaymentStatus,
  PaymentDetailResponse,
  PaymentsSummaryResponse,
  ApplicationsSummaryResponse,
  ApprovePaymentResponse,
  RejectPaymentResponse,
  SelfDeclaration,
  SelfDeclarationStatus,
  SelfDeclarationDetailResponse,
  ApproveSelfDeclarationResponse,
  RejectSelfDeclarationResponse,
  ConveningCommitteeMember,
  AdvisoryBodyMember,
  CommitteeTerm,
  CommitteeTermInput,
  SubCommitteeMember,
  SubCommitteeSlug,
  Teacher,
  TeacherFilters,
  BatchStudentFilters,
  BatchStudentPage,
  ExStudent,
  MemberIdCardData,
  StudentImportReport,
  DataList,
  DataListColumnInput,
  DataListRow,
  DataListRowPage,
  ExecutiveCommitteeEntry,
  MemberType,
  TermRoster,
  HonorBoardEntry,
  BatchRepresentative,
  AboutListResponse,
  HonorBoardRole,
  Download,
  EventListResponse,
  EventDetailResponse,
  EventRegistrationStatus,
  EventRegistrationsPage,
  ReviewEventRegistrationResponse,
  EventCardData,
  SouvenirBookData,
  EventStatus,
  EventKind,
  EventFeeInput,
  ScholarshipApplication,
  AdmitCardData,
  ScholarshipSignatories,
  ScholarshipApplicationStatus,
  ScholarshipListResponse,
  ScholarshipInput,
  ScholarshipDetailResponse,
  ScholarshipApplicationDetailResponse,
  ApproveScholarshipApplicationResponse,
  RejectScholarshipApplicationResponse,
  GalleryPhoto,
  NoticeItem,
  NewsItem,
  JobListing,
  SiteSettings,
  SiteSettingChange,
  UpdateSiteSettingsResponse,
  Program,
  ConstitutionPage,
  ConstitutionPagePayload,
  UploadedImage,
} from '@/types/api';
import { endpoints } from './endpoints';
import { getCookie, setCookie, removeCookie } from '@/lib/cookie';

const AUTH_TOKEN_COOKIE = 'auth_token';

/** Append an event fee list as fees[i][type|name|amount|id] (order = display order). */
function appendFees(form: FormData, fees: EventFeeInput[]): void {
  fees.forEach((fee, i) => {
    if (fee.id != null) form.append(`fees[${i}][id]`, String(fee.id));
    form.append(`fees[${i}][type]`, fee.type);
    form.append(`fees[${i}][name]`, fee.name);
    form.append(`fees[${i}][amount]`, fee.amount.trim());
    form.append(`fees[${i}][needs_batch]`, fee.needs_batch ? '1' : '0');
  });
}

class ApiClient {
  private client: AxiosInstance;
  private baseURL: string;

  constructor(baseURL: string = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000') {
    this.baseURL = baseURL;
    this.client = axios.create({
      baseURL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor: add auth token; drop Content-Type for FormData so multipart is used
    this.client.interceptors.request.use(
      (config) => {
        const token = this.getToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        if (config.data instanceof FormData) {
          delete config.headers['Content-Type'];
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError<ApiError>) => {
        // Handle 401 - Unauthorized (token expired/invalid)
        if (error.response?.status === 401) {
          this.clearToken();
          // Redirect to login will be handled by ProtectedRoute
        }

        // Transform error to a more usable format
        if (error.response) {
          const apiError: ApiError = {
            message:
              error.response.data?.message ||
              `HTTP error! status: ${error.response.status}`,
            errors: error.response.data?.errors,
          };
          return Promise.reject(apiError);
        }
        return Promise.reject({
          message: error.message || 'An error occurred',
        } as ApiError);
      }
    );
  }

  getToken(): string | null {
    return getCookie(AUTH_TOKEN_COOKIE);
  }

  setToken(token: string): void {
    setCookie(AUTH_TOKEN_COOKIE, token);
  }

  clearToken(): void {
    removeCookie(AUTH_TOKEN_COOKIE);
  }

  // Authentication methods
  async login(email: string, password: string): Promise<LoginResponse> {
    const response = await this.client.post<LoginResponse>(endpoints.login, {
      email_or_phone: email,
      password,
    });
    if (response.data.token) {
      this.setToken(response.data.token);
    }
    return response.data;
  }

  async logout(): Promise<LogoutResponse> {
    const response = await this.client.post<LogoutResponse>(endpoints.logout);
    this.clearToken();
    return response.data;
  }

  async getCurrentUser(): Promise<User> {
    const response = await this.client.get<User>(endpoints.currentUser);
    return response.data;
  }

  // Membership Applications methods
  async getApplications(
    status?: ApplicationStatus,
    perPage?: number,
    page?: number
  ): Promise<PaginatedResponse<MembershipApplication>> {
    const params: Record<string, string | number> = {};
    if (status) params.status = status;
    if (perPage != null) params.per_page = perPage;
    if (page != null && page > 1) params.page = page;
    const response = await this.client.get<
      PaginatedResponse<MembershipApplication>
    >(endpoints.applications, { params });
    return response.data;
  }

  async getApplication(
    id: number
  ): Promise<ApplicationDetailResponse> {
    const response = await this.client.get<ApplicationDetailResponse>(
      endpoints.application(id)
    );
    return response.data;
  }

  async approveApplication(
    id: number
  ): Promise<ApproveApplicationResponse> {
    const response = await this.client.post<ApproveApplicationResponse>(
      endpoints.approveApplication(id)
    );
    return response.data;
  }

  async rejectApplication(
    id: number,
    options: { reason?: string; notify?: boolean } = {}
  ): Promise<RejectApplicationResponse> {
    const response = await this.client.post<RejectApplicationResponse>(
      endpoints.rejectApplication(id),
      { reason: options.reason?.trim() || null, notify: options.notify ?? true }
    );
    return response.data;
  }

  async getApplicationMessages(id: number): Promise<ApplicantMessage[]> {
    const response = await this.client.get<{ data: ApplicantMessage[] }>(
      endpoints.applicationMessages(id)
    );
    return response.data.data;
  }

  async sendApplicationMessage(id: number, body: string): Promise<ApplicantMessage> {
    const response = await this.client.post<{ data: ApplicantMessage }>(
      endpoints.applicationMessages(id),
      { body }
    );
    return response.data.data;
  }

  async getApplicationRegistrationForm(id: number): Promise<RegistrationFormData> {
    const response = await this.client.get<{ data: RegistrationFormData }>(
      endpoints.applicationRegistrationForm(id)
    );
    return response.data.data;
  }

  async getMemberRegistrationForm(id: number): Promise<RegistrationFormData> {
    const response = await this.client.get<{ data: RegistrationFormData }>(
      endpoints.memberRegistrationForm(id)
    );
    return response.data.data;
  }

  async getSelfDeclarationForm(id: number): Promise<SelfDeclarationFormData> {
    const response = await this.client.get<{ data: SelfDeclarationFormData }>(
      endpoints.selfDeclarationForm(id)
    );
    return response.data.data;
  }

  // Member Management
  async getMembers(
    search?: string,
    primaryMemberType?: MembershipType,
    page: number = 1,
    perPage?: number,
    bloodDonors?: boolean,
    bloodGroup?: string,
    batchYear?: number
  ): Promise<PaginatedResponse<Member>> {
    const params: Record<string, string> = {};
    if (search) params.search = search;
    if (primaryMemberType) params.primary_member_type = primaryMemberType;
    if (page > 1) params.page = page.toString();
    if (perPage != null) params.per_page = perPage.toString();
    if (bloodDonors) params.blood_donors = '1';
    if (bloodGroup) params.blood_group = bloodGroup;
    if (batchYear != null) params.batch_year = batchYear.toString();
    const response = await this.client.get<PaginatedResponse<Member>>(
      endpoints.members,
      { params }
    );
    return response.data;
  }

  /** Batch years (SSC, or JSC when there is no SSC) that members belong to, newest first. */
  async getMemberBatchYears(): Promise<number[]> {
    const response = await this.client.get<{ data: number[] }>(endpoints.memberBatchYears);
    return response.data.data;
  }

  /**
   * Edit a pending or rejected application. Sent as multipart (POST + _method=PUT) so files can be
   * replaced; null is sent as an empty string, which Laravel turns back into null.
   */
  async updateApplication(
    id: number,
    data: UpdateApplicationPayload
  ): Promise<{ data: MembershipApplication }> {
    const form = new FormData();
    form.append('_method', 'PUT');
    for (const [key, value] of Object.entries(data)) {
      if (value === undefined) continue;
      if (value instanceof File) {
        form.append(key, value);
      } else if (typeof value === 'boolean') {
        form.append(key, value ? '1' : '0');
      } else {
        form.append(key, value ?? '');
      }
    }
    const response = await this.client.post<{ data: MembershipApplication }>(
      endpoints.application(id),
      form
    );
    return response.data;
  }

  async getMember(id: number): Promise<{ data: Member }> {
    const response = await this.client.get<{ data: Member }>(
      endpoints.member(id)
    );
    return response.data;
  }

  async updateMember(
    id: number,
    data: {
      name: string;
      email?: string | null;
      phone: string;
      lives_abroad?: boolean;
      foreign_phone?: string | null;
    }
  ): Promise<Member & { phone_changed?: boolean }> {
    const response = await this.client.put<
      Member & { phone_changed?: boolean }
    >(endpoints.updateMember(id), data);
    return response.data;
  }

  async resendSms(id: number): Promise<{ message: string }> {
    const response = await this.client.post<{ message: string }>(
      endpoints.resendSms(id)
    );
    return response.data;
  }

  async getMemberIdCard(id: number): Promise<MemberIdCardData> {
    const response = await this.client.get<{ data: MemberIdCardData }>(endpoints.memberIdCard(id));
    return response.data.data;
  }

  /** Give the member a new QR code; cards with the old one stop working. */
  async replaceMemberIdCardCode(id: number): Promise<MemberIdCardData> {
    const response = await this.client.post<{ data: MemberIdCardData }>(endpoints.memberIdCardNewCode(id));
    return response.data.data;
  }

  async renewMembership(
    id: number,
    years: 1 | 2 | 3
  ): Promise<{ data: Member }> {
    const response = await this.client.post<{ data: Member }>(
      endpoints.renewMembership(id),
      { years }
    );
    return response.data;
  }

  async disableMember(id: number): Promise<Member> {
    const response = await this.client.post<{ data: Member }>(
      endpoints.disableMember(id)
    );
    const body = response.data as { data?: Member };
    return body.data ?? body as Member;
  }

  async enableMember(id: number): Promise<Member> {
    const response = await this.client.post<{ data: Member }>(
      endpoints.enableMember(id)
    );
    const body = response.data as { data?: Member };
    return body.data ?? body as Member;
  }

  async deleteMember(id: number): Promise<{ message: string }> {
    const response = await this.client.delete<{ message: string }>(
      endpoints.deleteMember(id)
    );
    return response.data;
  }

  async updateMemberProfile(
    id: number,
    data: {
      name_bangla?: string | null;
      father_name?: string | null;
      mother_name?: string | null;
      gender?: string | null;
      jsc_year?: number | null;
      ssc_year?: number | null;
      highest_educational_degree?: string | null;
      present_address?: string | null;
      permanent_address?: string | null;
      profession?: string | null;
      designation?: string | null;
      institute_name?: string | null;
      t_shirt_size?: string | null;
      blood_group?: string | null;
      comments?: string | null;
    },
    files: { photo?: File; signature?: File } = {}
  ): Promise<{ data: Member }> {
    if (!files.photo && !files.signature) {
      const response = await this.client.put<{ data: Member }>(
        endpoints.memberProfile(id),
        data
      );
      return response.data;
    }

    // Replacing a photo or signature needs multipart (POST + _method=PUT); '' becomes null in Laravel.
    const form = new FormData();
    form.append('_method', 'PUT');
    for (const [key, value] of Object.entries(data)) {
      if (value === undefined) continue;
      form.append(key, value === null ? '' : String(value));
    }
    if (files.photo) form.append('photo', files.photo);
    if (files.signature) form.append('signature', files.signature);
    const response = await this.client.post<{ data: Member }>(
      endpoints.memberProfile(id),
      form
    );
    return response.data;
  }

  // Payment Management
  async getPayments(
    status?: PaymentStatus,
    perPage?: number,
    page?: number
  ): Promise<PaginatedResponse<Payment>> {
    const params: Record<string, string | number> = status ? { status } : {};
    if (perPage != null) params.per_page = perPage;
    if (page != null && page > 1) params.page = page;
    const response = await this.client.get<PaginatedResponse<Payment>>(
      endpoints.payments,
      { params }
    );
    return response.data;
  }

  async getApplicationsSummary(year?: number): Promise<ApplicationsSummaryResponse> {
    const response = await this.client.get<ApplicationsSummaryResponse>(
      endpoints.applicationsSummary,
      { params: { year } }
    );
    return response.data;
  }

  async getPaymentsSummary(year?: number): Promise<PaymentsSummaryResponse> {
    const response = await this.client.get<PaymentsSummaryResponse>(
      endpoints.paymentsSummary,
      { params: { year } }
    );
    return response.data;
  }

  async getPayment(id: number): Promise<PaymentDetailResponse> {
    const response = await this.client.get<PaymentDetailResponse>(
      endpoints.payment(id)
    );
    return response.data;
  }

  async updatePayment(
    id: number,
    data: Partial<Payment>
  ): Promise<PaymentDetailResponse> {
    const response = await this.client.put<PaymentDetailResponse>(
      endpoints.payment(id),
      data
    );
    return response.data;
  }

  async approvePayment(id: number): Promise<ApprovePaymentResponse> {
    const response = await this.client.post<ApprovePaymentResponse>(
      endpoints.approvePayment(id)
    );
    return response.data;
  }

  async rejectPayment(id: number): Promise<RejectPaymentResponse> {
    const response = await this.client.post<RejectPaymentResponse>(
      endpoints.rejectPayment(id)
    );
    return response.data;
  }

  // Self Declaration Management
  async getSelfDeclarations(
    status?: SelfDeclarationStatus,
    perPage?: number,
    page?: number,
    termId?: number | null
  ): Promise<PaginatedResponse<SelfDeclaration>> {
    const params: Record<string, string | number> = status ? { status } : {};
    if (termId != null) params.term = termId;
    if (perPage != null) params.per_page = perPage;
    if (page != null && page > 1) params.page = page;
    const response = await this.client.get<PaginatedResponse<SelfDeclaration>>(
      endpoints.selfDeclarations,
      { params }
    );
    return response.data;
  }

  async getSelfDeclaration(id: number): Promise<SelfDeclarationDetailResponse> {
    const response = await this.client.get<SelfDeclarationDetailResponse>(
      endpoints.selfDeclaration(id)
    );
    return response.data;
  }

  async approveSelfDeclaration(
    id: number
  ): Promise<ApproveSelfDeclarationResponse> {
    const response = await this.client.post<ApproveSelfDeclarationResponse>(
      endpoints.approveSelfDeclaration(id)
    );
    return response.data;
  }

  async rejectSelfDeclaration(
    id: number,
    rejectedReason?: string
  ): Promise<RejectSelfDeclarationResponse> {
    const response = await this.client.post<RejectSelfDeclarationResponse>(
      endpoints.rejectSelfDeclaration(id),
      { rejected_reason: rejectedReason }
    );
    return response.data;
  }

  // Scholarships
  async getScholarships(isActive?: boolean): Promise<ScholarshipListResponse> {
    const params = isActive !== undefined ? { is_active: isActive } : {};
    const response = await this.client.get<ScholarshipListResponse>(
      endpoints.scholarships,
      { params }
    );
    return response.data;
  }

  async getScholarship(id: number): Promise<ScholarshipDetailResponse> {
    const response = await this.client.get<ScholarshipDetailResponse>(
      endpoints.scholarship(id)
    );
    return response.data;
  }

  /** Multipart, so the convener signature can go along; '' becomes null in Laravel. */
  private buildScholarshipFormData(data: ScholarshipInput): FormData {
    const form = new FormData();
    for (const [key, value] of Object.entries(data)) {
      if (value === undefined) continue;
      if (Array.isArray(value)) {
        value.forEach((item) => form.append(`${key}[]`, item));
      } else if (value instanceof File) {
        form.append(key, value);
      } else if (typeof value === 'boolean') {
        form.append(key, value ? '1' : '0');
      } else {
        form.append(key, value === null ? '' : String(value));
      }
    }
    return form;
  }

  async createScholarship(data: ScholarshipInput): Promise<ScholarshipDetailResponse> {
    const response = await this.client.post<ScholarshipDetailResponse>(
      endpoints.scholarships,
      this.buildScholarshipFormData(data)
    );
    return response.data;
  }

  async updateScholarship(
    id: number,
    data: ScholarshipInput
  ): Promise<ScholarshipDetailResponse> {
    const form = this.buildScholarshipFormData(data);
    form.append('_method', 'PUT');
    const response = await this.client.post<ScholarshipDetailResponse>(
      endpoints.scholarship(id),
      form
    );
    return response.data;
  }

  async deleteScholarship(id: number): Promise<void> {
    await this.client.delete(endpoints.scholarship(id));
  }

  // Scholarship Applications
  async getScholarshipApplications(
    status?: ScholarshipApplicationStatus,
    scholarshipId?: number,
    perPage?: number,
    page?: number
  ): Promise<PaginatedResponse<ScholarshipApplication>> {
    const params: Record<string, string | number> = {};
    if (status) params.status = status;
    if (scholarshipId) params.scholarship_id = scholarshipId;
    if (perPage != null) params.per_page = perPage;
    if (page != null && page > 1) params.page = page;
    const response = await this.client.get<
      PaginatedResponse<ScholarshipApplication>
    >(endpoints.scholarshipApplications, { params });
    return response.data;
  }

  async getScholarshipApplication(
    id: number
  ): Promise<ScholarshipApplicationDetailResponse> {
    const response = await this.client.get<ScholarshipApplicationDetailResponse>(
      endpoints.scholarshipApplication(id)
    );
    return response.data;
  }

  async approveScholarshipApplication(
    id: number
  ): Promise<ApproveScholarshipApplicationResponse> {
    const response = await this.client.post<ApproveScholarshipApplicationResponse>(
      endpoints.approveScholarshipApplication(id)
    );
    return response.data;
  }

  async markScholarshipWinner(id: number, grade: string): Promise<ScholarshipApplicationDetailResponse> {
    const response = await this.client.put<ScholarshipApplicationDetailResponse>(
      endpoints.scholarshipApplicationWinner(id),
      { scholarship_grade: grade }
    );
    return response.data;
  }

  async unmarkScholarshipWinner(id: number): Promise<ScholarshipApplicationDetailResponse> {
    const response = await this.client.delete<ScholarshipApplicationDetailResponse>(
      endpoints.scholarshipApplicationWinner(id)
    );
    return response.data;
  }

  async getScholarshipGrades(): Promise<string[]> {
    const response = await this.client.get<{ data: string[] }>(endpoints.scholarshipGrades);
    return response.data.data;
  }

  /** Everything printed on the applicant's admit card. */
  async getScholarshipAdmitCard(id: number): Promise<AdmitCardData> {
    const response = await this.client.get<{ data: AdmitCardData }>(endpoints.scholarshipAdmitCard(id));
    return response.data.data;
  }

  /** Signatures printed on a winner's certificate. */
  async getScholarshipCertificateSignatories(id: number): Promise<ScholarshipSignatories> {
    const response = await this.client.get<{ data: ScholarshipSignatories }>(
      endpoints.scholarshipCertificateSignatories(id)
    );
    return response.data.data;
  }

  /** Texts the applicant their admit card link again. */
  async sendAdmitCardSms(id: number): Promise<ApproveScholarshipApplicationResponse> {
    const response = await this.client.post<ApproveScholarshipApplicationResponse>(
      endpoints.scholarshipAdmitCardSms(id)
    );
    return response.data;
  }

  async rejectScholarshipApplication(
    id: number,
    rejectedReason?: string
  ): Promise<RejectScholarshipApplicationResponse> {
    const response = await this.client.post<RejectScholarshipApplicationResponse>(
      endpoints.rejectScholarshipApplication(id),
      { rejected_reason: rejectedReason }
    );
    return response.data;
  }

  private buildAboutFormData(
    data: Record<string, string | number | File | null | undefined>,
    isPut = false
  ): FormData {
    const form = new FormData();
    if (isPut) {
      form.append('_method', 'PUT');
    }
    for (const [key, value] of Object.entries(data)) {
      if (value === undefined) continue;
      if (value instanceof File) {
        form.append(key, value);
      } else if (value !== null) {
        form.append(key, String(value));
      }
    }
    return form;
  }

  // About Us - Convening Committee
  async getConveningCommittee(): Promise<AboutListResponse<ConveningCommitteeMember>> {
    const response = await this.client.get<AboutListResponse<ConveningCommitteeMember>>(
      endpoints.conveningCommittee
    );
    return response.data;
  }

  async createConveningCommitteeMember(
    data: Omit<ConveningCommitteeMember, 'id' | 'created_at' | 'updated_at'> & {
      photo?: File | null;
    }
  ): Promise<{ data: ConveningCommitteeMember }> {
    const body = this.buildAboutFormData(data);
    const response = await this.client.post<{ data: ConveningCommitteeMember }>(
      endpoints.conveningCommittee,
      body
    );
    return response.data;
  }

  async updateConveningCommitteeMember(
    id: number,
    data: Partial<Omit<ConveningCommitteeMember, 'id' | 'created_at' | 'updated_at'>> & {
      photo?: File | null;
    }
  ): Promise<{ data: ConveningCommitteeMember }> {
    const body = this.buildAboutFormData(data, true);
    const response = await this.client.post<{ data: ConveningCommitteeMember }>(
      endpoints.conveningCommitteeMember(id),
      body
    );
    return response.data;
  }

  async deleteConveningCommitteeMember(id: number): Promise<void> {
    await this.client.delete(endpoints.conveningCommitteeMember(id));
  }

  // About Us - Advisory Body
  async getAdvisoryBody(termId?: number): Promise<TermRoster<AdvisoryBodyMember>> {
    const response = await this.client.get<TermRoster<AdvisoryBodyMember>>(
      endpoints.advisoryBody,
      { params: termId ? { term: termId } : {} }
    );
    return response.data;
  }

  // Committee terms
  async getCommitteeTerms(): Promise<{ data: CommitteeTerm[] }> {
    const response = await this.client.get<{ data: CommitteeTerm[] }>(endpoints.committeeTerms);
    return response.data;
  }

  async createCommitteeTerm(data: CommitteeTermInput): Promise<{ data: CommitteeTerm }> {
    const response = await this.client.post<{ data: CommitteeTerm }>(endpoints.committeeTerms, data);
    return response.data;
  }

  async updateCommitteeTerm(
    id: number,
    data: Pick<CommitteeTermInput, 'label' | 'starts_on' | 'ends_on'>
  ): Promise<{ data: CommitteeTerm }> {
    const response = await this.client.put<{ data: CommitteeTerm }>(endpoints.committeeTerm(id), data);
    return response.data;
  }

  async deleteCommitteeTerm(id: number): Promise<void> {
    await this.client.delete(endpoints.committeeTerm(id));
  }

  // Executive committee (per term)
  async getExecutiveCommittee(termId: number): Promise<{ data: ExecutiveCommitteeEntry[] }> {
    const response = await this.client.get<{ data: ExecutiveCommitteeEntry[] }>(
      endpoints.executiveCommittee,
      { params: { term: termId } }
    );
    return response.data;
  }

  async createExecutiveCommitteeMember(data: FormData): Promise<{ data: ExecutiveCommitteeEntry }> {
    const response = await this.client.post<{ data: ExecutiveCommitteeEntry }>(
      endpoints.executiveCommittee,
      data
    );
    return response.data;
  }

  async updateExecutiveCommitteeMember(
    id: number,
    data: FormData
  ): Promise<{ data: ExecutiveCommitteeEntry }> {
    data.set('_method', 'PUT');
    const response = await this.client.post<{ data: ExecutiveCommitteeEntry }>(
      endpoints.executiveCommitteeMember(id),
      data
    );
    return response.data;
  }

  async deleteExecutiveCommitteeMember(id: number): Promise<void> {
    await this.client.delete(endpoints.executiveCommitteeMember(id));
  }

  // Organising committee and sub-committees (per term)
  async getSubCommittee(
    committee: SubCommitteeSlug,
    termId: number,
    search?: string
  ): Promise<TermRoster<SubCommitteeMember>> {
    const response = await this.client.get<TermRoster<SubCommitteeMember>>(endpoints.subCommittees, {
      params: { committee, term: termId, ...(search ? { search } : {}) },
    });
    return response.data;
  }

  async createSubCommitteeMember(data: FormData): Promise<{ data: SubCommitteeMember }> {
    const response = await this.client.post<{ data: SubCommitteeMember }>(endpoints.subCommittees, data);
    return response.data;
  }

  async updateSubCommitteeMember(id: number, data: FormData): Promise<{ data: SubCommitteeMember }> {
    data.set('_method', 'PUT');
    const response = await this.client.post<{ data: SubCommitteeMember }>(
      endpoints.subCommitteeMember(id),
      data
    );
    return response.data;
  }

  async deleteSubCommitteeMember(id: number): Promise<void> {
    await this.client.delete(endpoints.subCommitteeMember(id));
  }

  async reorderSubCommitteeMembers(
    termId: number,
    committee: SubCommitteeSlug,
    ids: number[]
  ): Promise<{ data: SubCommitteeMember[] }> {
    const response = await this.client.post<{ data: SubCommitteeMember[] }>(endpoints.subCommitteesReorder, {
      committee_term_id: termId,
      committee,
      ids,
    });
    return response.data;
  }

  // Teachers & staff
  async getTeachers(filters: TeacherFilters = {}): Promise<{ data: Teacher[] }> {
    const response = await this.client.get<{ data: Teacher[] }>(endpoints.teachers, { params: filters });
    return response.data;
  }

  async createTeacher(data: FormData): Promise<{ data: Teacher }> {
    const response = await this.client.post<{ data: Teacher }>(endpoints.teachers, data);
    return response.data;
  }

  async updateTeacher(id: number, data: FormData): Promise<{ data: Teacher }> {
    data.set('_method', 'PUT');
    const response = await this.client.post<{ data: Teacher }>(endpoints.teacher(id), data);
    return response.data;
  }

  async deleteTeacher(id: number): Promise<void> {
    await this.client.delete(endpoints.teacher(id));
  }

  async reorderTeachers(ids: number[]): Promise<{ data: Teacher[] }> {
    const response = await this.client.post<{ data: Teacher[] }>(endpoints.teachersReorder, { ids });
    return response.data;
  }

  // Batch-wise student list and ex-students
  async getBatchStudents(filters: BatchStudentFilters = {}): Promise<BatchStudentPage> {
    const response = await this.client.get<BatchStudentPage>(endpoints.batchStudents, { params: filters });
    return response.data;
  }

  async getBatchStudentYears(): Promise<{ data: number[] }> {
    const response = await this.client.get<{ data: number[] }>(endpoints.batchStudentYears);
    return response.data;
  }

  /** What uploading this Excel file would do. Saves nothing. */
  async checkStudentImport(file: File): Promise<StudentImportReport> {
    const form = new FormData();
    form.append('file', file);
    const response = await this.client.post<{ data: StudentImportReport }>(endpoints.studentImportCheck, form);
    return response.data.data;
  }

  /** Add the file's ready rows, and the repeats whose row numbers are given. Returns how many were added. */
  async importStudents(file: File, addAnyway: number[]): Promise<number> {
    const form = new FormData();
    form.append('file', file);
    addAnyway.forEach((row) => form.append('add_anyway[]', String(row)));
    const response = await this.client.post<{ data: { added: number } }>(endpoints.studentImport, form);
    return response.data.data.added;
  }

  async getExStudent(id: number): Promise<{ data: ExStudent }> {
    const response = await this.client.get<{ data: ExStudent }>(endpoints.exStudent(id));
    return response.data;
  }

  async createExStudent(data: FormData): Promise<{ data: ExStudent }> {
    const response = await this.client.post<{ data: ExStudent }>(endpoints.exStudents, data);
    return response.data;
  }

  async updateExStudent(id: number, data: FormData): Promise<{ data: ExStudent }> {
    data.set('_method', 'PUT');
    const response = await this.client.post<{ data: ExStudent }>(endpoints.exStudent(id), data);
    return response.data;
  }

  async deleteExStudent(id: number): Promise<void> {
    await this.client.delete(endpoints.exStudent(id));
  }

  async linkExStudent(id: number, memberId: string): Promise<{ data: ExStudent }> {
    const response = await this.client.post<{ data: ExStudent }>(endpoints.exStudentLink(id), { member_id: memberId });
    return response.data;
  }

  async unlinkExStudent(id: number): Promise<{ data: ExStudent }> {
    const response = await this.client.delete<{ data: ExStudent }>(endpoints.exStudentLink(id));
    return response.data;
  }

  // List builder
  async getDataLists(): Promise<{ data: DataList[] }> {
    const response = await this.client.get<{ data: DataList[] }>(endpoints.dataLists);
    return response.data;
  }

  async getDataList(slug: string): Promise<{ data: DataList }> {
    const response = await this.client.get<{ data: DataList }>(endpoints.dataList(slug));
    return response.data;
  }

  async createDataList(input: { name: string; group: string }): Promise<{ data: DataList }> {
    const response = await this.client.post<{ data: DataList }>(endpoints.dataLists, input);
    return response.data;
  }

  async updateDataList(slug: string, input: { name: string; group: string }): Promise<{ data: DataList }> {
    const response = await this.client.put<{ data: DataList }>(endpoints.dataList(slug), input);
    return response.data;
  }

  async deleteDataList(slug: string): Promise<void> {
    await this.client.delete(endpoints.dataList(slug));
  }

  async createDataListColumn(slug: string, input: DataListColumnInput): Promise<{ data: DataList }> {
    const response = await this.client.post<{ data: DataList }>(endpoints.dataListColumns(slug), input);
    return response.data;
  }

  async updateDataListColumn(slug: string, id: number, input: DataListColumnInput): Promise<{ data: DataList }> {
    const response = await this.client.put<{ data: DataList }>(endpoints.dataListColumn(slug, id), input);
    return response.data;
  }

  async deleteDataListColumn(slug: string, id: number): Promise<{ data: DataList }> {
    const response = await this.client.delete<{ data: DataList }>(endpoints.dataListColumn(slug, id));
    return response.data;
  }

  async reorderDataListColumns(slug: string, ids: number[]): Promise<{ data: DataList }> {
    const response = await this.client.post<{ data: DataList }>(endpoints.dataListColumnsReorder(slug), { ids });
    return response.data;
  }

  async getDataListRows(slug: string, params: { search?: string; page?: number; per_page?: number }): Promise<DataListRowPage> {
    const response = await this.client.get<DataListRowPage>(endpoints.dataListRows(slug), { params });
    return response.data;
  }

  async createDataListRow(slug: string, data: FormData): Promise<{ data: DataListRow }> {
    const response = await this.client.post<{ data: DataListRow }>(endpoints.dataListRows(slug), data);
    return response.data;
  }

  async updateDataListRow(slug: string, id: number, data: FormData): Promise<{ data: DataListRow }> {
    data.set('_method', 'PUT');
    const response = await this.client.post<{ data: DataListRow }>(endpoints.dataListRow(slug, id), data);
    return response.data;
  }

  async deleteDataListRow(slug: string, id: number): Promise<void> {
    await this.client.delete(endpoints.dataListRow(slug, id));
  }

  async moveDataListRow(slug: string, id: number, direction: 'up' | 'down'): Promise<void> {
    await this.client.post(endpoints.dataListRowMove(slug, id), { direction });
  }

  async getMemberTypes(): Promise<{ data: MemberType[] }> {
    const response = await this.client.get<{ data: MemberType[] }>(endpoints.memberTypes);
    return response.data;
  }

  async createAdvisoryBodyMember(
    data: Omit<AdvisoryBodyMember, 'id' | 'created_at' | 'updated_at'> & {
      photo?: File | null;
    }
  ): Promise<{ data: AdvisoryBodyMember }> {
    const body = this.buildAboutFormData(data);
    const response = await this.client.post<{ data: AdvisoryBodyMember }>(
      endpoints.advisoryBody,
      body
    );
    return response.data;
  }

  async updateAdvisoryBodyMember(
    id: number,
    data: Partial<Omit<AdvisoryBodyMember, 'id' | 'created_at' | 'updated_at'>> & {
      photo?: File | null;
    }
  ): Promise<{ data: AdvisoryBodyMember }> {
    const body = this.buildAboutFormData(data, true);
    const response = await this.client.post<{ data: AdvisoryBodyMember }>(
      endpoints.advisoryBodyMember(id),
      body
    );
    return response.data;
  }

  async deleteAdvisoryBodyMember(id: number): Promise<void> {
    await this.client.delete(endpoints.advisoryBodyMember(id));
  }

  // About Us - Honor Board
  async getHonorBoard(role?: HonorBoardRole): Promise<AboutListResponse<HonorBoardEntry>> {
    const params = role ? { role } : {};
    const response = await this.client.get<AboutListResponse<HonorBoardEntry>>(
      endpoints.honorBoard,
      { params }
    );
    return response.data;
  }

  async createHonorBoardEntry(
    data: Omit<HonorBoardEntry, 'id' | 'created_at' | 'updated_at'> & {
      photo?: File | null;
    }
  ): Promise<{ data: HonorBoardEntry }> {
    const body = this.buildAboutFormData(data);
    const response = await this.client.post<{ data: HonorBoardEntry }>(
      endpoints.honorBoard,
      body
    );
    return response.data;
  }

  async updateHonorBoardEntry(
    id: number,
    data: Partial<Omit<HonorBoardEntry, 'id' | 'created_at' | 'updated_at'>> & {
      photo?: File | null;
    }
  ): Promise<{ data: HonorBoardEntry }> {
    const body = this.buildAboutFormData(data, true);
    const response = await this.client.post<{ data: HonorBoardEntry }>(
      endpoints.honorBoardEntry(id),
      body
    );
    return response.data;
  }

  async deleteHonorBoardEntry(id: number): Promise<void> {
    await this.client.delete(endpoints.honorBoardEntry(id));
  }

  // About Us - Batch Representatives
  async getBatchRepresentatives(): Promise<AboutListResponse<BatchRepresentative>> {
    const response = await this.client.get<AboutListResponse<BatchRepresentative>>(
      endpoints.batchRepresentatives
    );
    return response.data;
  }

  async createBatchRepresentative(
    data: Omit<BatchRepresentative, 'id' | 'created_at' | 'updated_at'> & {
      photo?: File | null;
    }
  ): Promise<{ data: BatchRepresentative }> {
    const body = this.buildAboutFormData(data);
    const response = await this.client.post<{ data: BatchRepresentative }>(
      endpoints.batchRepresentatives,
      body
    );
    return response.data;
  }

  async updateBatchRepresentative(
    id: number,
    data: Partial<Omit<BatchRepresentative, 'id' | 'created_at' | 'updated_at'>> & {
      photo?: File | null;
    }
  ): Promise<{ data: BatchRepresentative }> {
    const body = this.buildAboutFormData(data, true);
    const response = await this.client.post<{ data: BatchRepresentative }>(
      endpoints.batchRepresentative(id),
      body
    );
    return response.data;
  }

  async deleteBatchRepresentative(id: number): Promise<void> {
    await this.client.delete(endpoints.batchRepresentative(id));
  }

  // Downloads
  async getDownloads(): Promise<AboutListResponse<Download>> {
    const response = await this.client.get<AboutListResponse<Download>>(
      endpoints.downloads
    );
    return response.data;
  }

  async createDownload(data: {
    title: string;
    description?: string | null;
    file: File;
  }): Promise<{ data: Download }> {
    const body = this.buildAboutFormData({
      title: data.title,
      description: data.description ?? null,
      file: data.file,
    });
    const response = await this.client.post<{ data: Download }>(
      endpoints.downloads,
      body
    );
    return response.data;
  }

  async updateDownload(
    id: number,
    data: {
      title?: string;
      description?: string | null;
      file?: File | null;
    }
  ): Promise<{ data: Download }> {
    const body = this.buildAboutFormData(
      {
        title: data.title,
        description: data.description,
        file: data.file ?? undefined,
      },
      true
    );
    const response = await this.client.post<{ data: Download }>(
      endpoints.download(id),
      body
    );
    return response.data;
  }

  async deleteDownload(id: number): Promise<void> {
    await this.client.delete(endpoints.download(id));
  }

  // Events
  async getEvents(params?: { status?: EventStatus }): Promise<EventListResponse> {
    const response = await this.client.get<EventListResponse>(
      endpoints.events,
      { params }
    );
    return response.data;
  }

  async getEvent(id: number): Promise<EventDetailResponse> {
    const response = await this.client.get<EventDetailResponse>(
      endpoints.event(id)
    );
    return response.data;
  }

  async createEvent(data: {
    title: string;
    card_title?: string | null;
    description?: string | null;
    short_description?: string | null;
    location?: string | null;
    event_at: string;
    registration_opens_at: string;
    registration_closes_at: string;
    status: EventStatus;
    cover_photo?: File | null;
    kind: EventKind;
    team_label?: string;
    fees: EventFeeInput[];
  }): Promise<EventDetailResponse> {
    const form = new FormData();
    form.append('title', data.title);
    if (data.card_title != null) form.append('card_title', data.card_title);
    if (data.description != null) form.append('description', data.description);
    if (data.short_description != null) form.append('short_description', data.short_description);
    if (data.location != null) form.append('location', data.location);
    form.append('event_at', data.event_at);
    form.append('registration_opens_at', data.registration_opens_at);
    form.append('registration_closes_at', data.registration_closes_at);
    form.append('status', data.status);
    if (data.cover_photo) form.append('cover_photo', data.cover_photo);
    form.append('kind', data.kind);
    if (data.team_label !== undefined) form.append('team_label', data.team_label);
    appendFees(form, data.fees);
    const response = await this.client.post<EventDetailResponse>(
      endpoints.events,
      form
    );
    return response.data;
  }

  async updateEvent(
    id: number,
    data: {
      title?: string;
      /** An empty string clears it (Laravel turns empty strings into null). */
      card_title?: string;
      description?: string | null;
      short_description?: string | null;
      location?: string | null;
      event_at?: string;
      registration_opens_at?: string;
      registration_closes_at?: string;
      status?: EventStatus;
      cover_photo?: File | null;
      kind?: EventKind;
      /** An empty string clears it. */
      team_label?: string;
      fees?: EventFeeInput[];
      photos?: File[];
    }
  ): Promise<EventDetailResponse> {
    const form = new FormData();
    form.append('_method', 'PUT');
    if (data.title != null) form.append('title', data.title);
    if (data.card_title !== undefined) form.append('card_title', data.card_title);
    if (data.description != null) form.append('description', data.description);
    if (data.short_description != null) form.append('short_description', data.short_description);
    if (data.location != null) form.append('location', data.location);
    if (data.event_at != null) form.append('event_at', data.event_at);
    if (data.registration_opens_at != null) form.append('registration_opens_at', data.registration_opens_at);
    if (data.registration_closes_at != null) form.append('registration_closes_at', data.registration_closes_at);
    if (data.status != null) form.append('status', data.status);
    if (data.cover_photo) form.append('cover_photo', data.cover_photo);
    if (data.kind != null) form.append('kind', data.kind);
    if (data.team_label !== undefined) form.append('team_label', data.team_label);
    if (data.fees) appendFees(form, data.fees);
    if (data.photos?.length) {
      data.photos.forEach((file) => form.append('photos[]', file));
    }
    const response = await this.client.post<EventDetailResponse>(
      endpoints.event(id),
      form
    );
    return response.data;
  }

  async deleteEvent(id: number): Promise<void> {
    await this.client.delete(endpoints.event(id));
  }

  async deleteEventPhoto(eventId: number, photoId: number): Promise<void> {
    await this.client.delete(endpoints.eventPhoto(eventId, photoId));
  }

  async getEventRegistrations(
    id: number,
    params?: { page?: number; per_page?: number; status?: EventRegistrationStatus }
  ): Promise<EventRegistrationsPage> {
    const response = await this.client.get<EventRegistrationsPage>(endpoints.eventRegistrations(id), { params });
    return response.data;
  }

  /** Approve (sends the card links), reject, or send the approval message again. */
  async reviewEventRegistration(
    eventId: number,
    registrationId: number,
    action: 'approve' | 'reject' | 'message',
    rejectedReason?: string
  ): Promise<ReviewEventRegistrationResponse> {
    const response = await this.client.post<ReviewEventRegistrationResponse>(
      endpoints.reviewEventRegistration(eventId, registrationId, action),
      rejectedReason ? { rejected_reason: rejectedReason } : {}
    );
    return response.data;
  }

  async getEventPhotoCardDesign(eventId: number): Promise<Blob> {
    const response = await this.client.get<Blob>(endpoints.eventPhotoCardDesign(eventId), { responseType: 'blob' });
    return response.data;
  }

  async uploadEventPhotoCardDesign(eventId: number, design: File): Promise<void> {
    const form = new FormData();
    form.append('design', design);
    await this.client.post(endpoints.eventPhotoCardDesign(eventId), form);
  }

  async deleteEventPhotoCardDesign(eventId: number): Promise<void> {
    await this.client.delete(endpoints.eventPhotoCardDesign(eventId));
  }

  /** Everything printed in the event's souvenir book. */
  async getSouvenirBook(eventId: number): Promise<SouvenirBookData> {
    const response = await this.client.get<{ data: SouvenirBookData }>(endpoints.eventSouvenirBook(eventId));
    return response.data.data;
  }

  async getEventRegistrationCard(eventId: number, registrationId: number): Promise<EventCardData> {
    const response = await this.client.get<{ data: EventCardData }>(
      endpoints.eventRegistrationCard(eventId, registrationId)
    );
    return response.data.data;
  }

  // Gallery photos
  async getGalleryPhotos(params?: { category?: string }): Promise<AboutListResponse<GalleryPhoto>> {
    const response = await this.client.get<AboutListResponse<GalleryPhoto>>(
      endpoints.galleryPhotos,
      { params }
    );
    return response.data;
  }

  async getGalleryPhoto(id: number): Promise<{ data: GalleryPhoto }> {
    const response = await this.client.get<{ data: GalleryPhoto }>(
      endpoints.galleryPhoto(id)
    );
    return response.data;
  }

  async createGalleryPhoto(data: {
    image: File;
    category: string;
  }): Promise<{ data: GalleryPhoto }> {
    const body = this.buildAboutFormData({
      image: data.image,
      category: data.category,
    });
    const response = await this.client.post<{ data: GalleryPhoto }>(
      endpoints.galleryPhotos,
      body
    );
    return response.data;
  }

  async updateGalleryPhoto(
    id: number,
    data: { image?: File | null; category?: string }
  ): Promise<{ data: GalleryPhoto }> {
    const body = this.buildAboutFormData({
      image: data.image ?? undefined,
      category: data.category,
    });
    const response = await this.client.put<{ data: GalleryPhoto }>(
      endpoints.galleryPhoto(id),
      body
    );
    return response.data;
  }

  async deleteGalleryPhoto(id: number): Promise<void> {
    await this.client.delete(endpoints.galleryPhoto(id));
  }

  // Notices (scrolling bar; super_admin sees all)
  async getNotices(): Promise<AboutListResponse<NoticeItem>> {
    const response = await this.client.get<AboutListResponse<NoticeItem>>(
      endpoints.notices
    );
    return response.data;
  }

  async getNotice(id: number): Promise<{ data: NoticeItem }> {
    const response = await this.client.get<{ data: NoticeItem }>(
      endpoints.notice(id)
    );
    return response.data;
  }

  async createNotice(data: {
    title: string;
    body?: string | null;
    is_active?: boolean;
    sort_order?: number;
  }): Promise<{ data: NoticeItem }> {
    const response = await this.client.post<{ data: NoticeItem }>(
      endpoints.notices,
      {
        title: data.title,
        body: data.body ?? null,
        is_active: data.is_active ?? true,
        sort_order: data.sort_order ?? 0,
      }
    );
    return response.data;
  }

  async updateNotice(
    id: number,
    data: Partial<{
      title: string;
      body: string | null;
      is_active: boolean;
      sort_order: number;
    }>
  ): Promise<{ data: NoticeItem }> {
    const response = await this.client.put<{ data: NoticeItem }>(
      endpoints.notice(id),
      data
    );
    return response.data;
  }

  async deleteNotice(id: number): Promise<void> {
    await this.client.delete(endpoints.notice(id));
  }

  // News
  async getNews(perPage?: number): Promise<AboutListResponse<NewsItem>> {
    const params = perPage != null ? { per_page: perPage } : {};
    const response = await this.client.get<AboutListResponse<NewsItem>>(
      endpoints.news,
      { params }
    );
    return response.data;
  }

  async getNewsItem(id: number): Promise<{ data: NewsItem }> {
    const response = await this.client.get<{ data: NewsItem }>(
      endpoints.newsItem(id)
    );
    return response.data;
  }

  async createNews(data: {
    slug?: string | null;
    title: string;
    description?: string | null;
    body?: string | null;
    image?: File | null;
    author?: string | null;
    published_at?: string | null;
    is_published?: boolean;
    sort_order?: number;
  }): Promise<{ data: NewsItem }> {
    const body = this.buildAboutFormData({
      slug: data.slug ?? null,
      title: data.title,
      description: data.description ?? null,
      body: data.body ?? null,
      image: data.image ?? undefined,
      author: data.author ?? null,
      published_at: data.published_at ?? null,
      is_published: data.is_published === true ? 1 : 0,
      sort_order: data.sort_order ?? 0,
    });
    const response = await this.client.post<{ data: NewsItem }>(
      endpoints.news,
      body
    );
    return response.data;
  }

  async updateNews(
    id: number,
    data: Partial<{
      slug: string | null;
      title: string;
      description: string | null;
      body: string | null;
      image: File | null;
      author: string | null;
      published_at: string | null;
      is_published: boolean;
      sort_order: number;
    }>
  ): Promise<{ data: NewsItem }> {
    const body = this.buildAboutFormData({
      slug: data.slug,
      title: data.title,
      description: data.description,
      body: data.body,
      image: data.image ?? undefined,
      author: data.author,
      published_at: data.published_at,
      is_published: data.is_published === true ? 1 : data.is_published === false ? 0 : undefined,
      sort_order: data.sort_order,
    });
    const response = await this.client.put<{ data: NewsItem }>(
      endpoints.newsItem(id),
      body
    );
    return response.data;
  }

  async deleteNews(id: number): Promise<void> {
    await this.client.delete(endpoints.newsItem(id));
  }

  // Jobs
  async getJobs(params?: { status?: string }): Promise<AboutListResponse<JobListing>> {
    const response = await this.client.get<AboutListResponse<JobListing>>(
      endpoints.jobs,
      { params }
    );
    return response.data;
  }

  async getJob(id: number): Promise<{ data: JobListing }> {
    const response = await this.client.get<{ data: JobListing }>(
      endpoints.job(id)
    );
    return response.data;
  }

  async createJob(data: {
    title: string;
    description?: string | null;
    company_name?: string | null;
    logo?: File | null;
    status?: 'active' | 'expired';
    application_url?: string | null;
    closes_at?: string | null;
  }): Promise<{ data: JobListing }> {
    const body = this.buildAboutFormData({
      title: data.title,
      description: data.description ?? null,
      company_name: data.company_name ?? null,
      logo: data.logo ?? undefined,
      status: data.status ?? 'active',
      application_url: data.application_url ?? null,
      closes_at: data.closes_at ?? null,
    });
    const response = await this.client.post<{ data: JobListing }>(
      endpoints.jobs,
      body
    );
    return response.data;
  }

  async updateJob(
    id: number,
    data: Partial<{
      title: string;
      description: string | null;
      company_name: string | null;
      logo: File | null;
      status: 'active' | 'expired';
      application_url: string | null;
      closes_at: string | null;
    }>
  ): Promise<{ data: JobListing }> {
    const body = this.buildAboutFormData(
      {
        title: data.title,
        description: data.description,
        company_name: data.company_name,
        logo: data.logo ?? undefined,
        status: data.status,
        application_url: data.application_url,
        closes_at: data.closes_at,
      },
      true
    );
    const response = await this.client.post<{ data: JobListing }>(
      endpoints.job(id),
      body
    );
    return response.data;
  }

  async deleteJob(id: number): Promise<void> {
    await this.client.delete(endpoints.job(id));
  }

  /**
   * Download an Excel export generated by the API and save it as `filename`. With `body` it is sent as a POST.
   */
  async downloadExcel(
    url: string,
    filename: string,
    params?: Record<string, string | number | boolean | undefined>,
    body?: FormData
  ): Promise<void> {
    try {
      const response = await this.client.request<Blob>({
        url,
        method: body ? 'post' : 'get',
        data: body,
        params,
        responseType: 'blob',
      });
      const objectUrl = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (error) {
      // Error bodies arrive as a Blob because of responseType; turn them back into JSON for handleApiError.
      if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
        try {
          error.response.data = JSON.parse(await error.response.data.text());
        } catch {
          // Leave the original data when the body isn't JSON.
        }
      }
      throw error;
    }
  }

  // Site settings (public read; super admin update)
  async getSiteSettings(): Promise<{ data: SiteSettings }> {
    const response = await this.client.get<{ data: SiteSettings }>(endpoints.siteSettings);
    return response.data;
  }

  async updateSiteSettings(form: FormData): Promise<UpdateSiteSettingsResponse> {
    form.set('_method', 'PUT');
    const response = await this.client.post<UpdateSiteSettingsResponse>(endpoints.siteSettings, form);
    return response.data;
  }

  async getSiteSettingChanges(prefix: string, page = 1): Promise<PaginatedResponse<SiteSettingChange>> {
    const response = await this.client.get<PaginatedResponse<SiteSettingChange>>(
      endpoints.siteSettingChanges,
      { params: { prefix, page } }
    );
    return response.data;
  }

  // Homepage programs (super admin gets hidden ones too)
  async getPrograms(): Promise<{ data: Program[] }> {
    const response = await this.client.get<{ data: Program[] }>(endpoints.programs);
    return response.data;
  }

  async createProgram(form: FormData): Promise<{ data: Program }> {
    const response = await this.client.post<{ data: Program }>(endpoints.programs, form);
    return response.data;
  }

  async updateProgram(id: number, form: FormData): Promise<{ data: Program }> {
    form.set('_method', 'PUT');
    const response = await this.client.post<{ data: Program }>(endpoints.program(id), form);
    return response.data;
  }

  async deleteProgram(id: number): Promise<void> {
    await this.client.delete(endpoints.program(id));
  }

  async reorderPrograms(ids: number[]): Promise<{ data: Program[] }> {
    const response = await this.client.post<{ data: Program[] }>(endpoints.programsReorder, { ids });
    return response.data;
  }

  // Constitution pages (pages + subpages)
  async getConstitutionPages(): Promise<{ data: ConstitutionPage[] }> {
    const response = await this.client.get<{ data: ConstitutionPage[] }>(endpoints.constitutionPages);
    return response.data;
  }

  async createConstitutionPage(payload: ConstitutionPagePayload): Promise<{ data: ConstitutionPage }> {
    const response = await this.client.post<{ data: ConstitutionPage }>(endpoints.constitutionPages, payload);
    return response.data;
  }

  async updateConstitutionPage(id: number, payload: ConstitutionPagePayload): Promise<{ data: ConstitutionPage }> {
    const response = await this.client.put<{ data: ConstitutionPage }>(endpoints.constitutionPage(id), payload);
    return response.data;
  }

  async deleteConstitutionPage(id: number): Promise<void> {
    await this.client.delete(endpoints.constitutionPage(id));
  }

  async reorderConstitutionPages(parentId: number | null, ids: number[]): Promise<{ data: ConstitutionPage[] }> {
    const response = await this.client.post<{ data: ConstitutionPage[] }>(endpoints.constitutionPagesReorder, {
      parent_id: parentId,
      ids,
    });
    return response.data;
  }

  async uploadConstitutionImage(file: File): Promise<{ data: UploadedImage }> {
    const form = new FormData();
    form.append('image', file);
    const response = await this.client.post<{ data: UploadedImage }>(endpoints.constitutionPageImages, form);
    return response.data;
  }
}

export const apiClient = new ApiClient();
