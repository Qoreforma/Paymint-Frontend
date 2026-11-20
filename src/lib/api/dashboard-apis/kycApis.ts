import api from "@/lib/api/axios";

export interface KycStatusResponse {
  currentTier: number;
  tierName: string;
  limits: {
    singleWithdrawalLimit: number;
    dailyWithdrawalLimit: number;
    dailyDepositLimit: number;
    currentDailyOutflow: number;
    remainingDailyOutflow: number;
    currentDailyDeposit: number;
    remainingDailyDeposit: number;
  };
  requirements: {
    tier1: {
      completed: boolean;
      label: string;
      emailVerified: boolean;
    };
    tier2: {
      completed: boolean;
      label: string;
      bvnVerified: boolean;
      ninVerified: boolean;
    };
    tier3: {
      completed: boolean;
      label: string;
      status: "not_submitted" | "pending" | "approved" | "rejected";
      rejectionReason?: string;
      submittedAt?: string;
      reviewedAt?: string;
    };
  };
}

export interface SubmitTier3KycPayload {
  addressProof: {
    url: string;
    address: string;
    state?: string;
    city?: string;
    postalCode?: string;
  };
  facialVerification: {
    url: string;
  };
  governmentId: {
    idType: "nin_slip" | "national_id" | "drivers_license" | "voters_card" | "passport";
    idNumber?: string;
    url: string;
  };
}

export async function getKycStatus(): Promise<KycStatusResponse> {
  const res = await api.get("/kyc/status");
  return res.data?.data || res.data;
}

export async function submitTier3Kyc(payload: SubmitTier3KycPayload): Promise<any> {
  const res = await api.post("/kyc/tier3/submit", payload);
  return res.data;
}
