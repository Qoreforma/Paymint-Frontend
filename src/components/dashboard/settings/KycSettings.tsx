import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  UploadCloud,
  FileText,
  Camera,
  CreditCard,
  ArrowLeft,
  Loader2,
  Lock,
  Info,
  Check,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { getKycStatus, submitTier3Kyc, SubmitTier3KycPayload } from "@/lib/api/dashboard-apis/kycApis";
import { uploadToImageKit } from "@/lib/api/dashboard-apis/settingsApis";
import { formatAmount } from "@/lib/utils";
import CustomButton from "@/components/CustomButton";

const KycSettings = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [showSubmitForm, setShowSubmitForm] = useState(false);

  // Form state
  const [address, setAddress] = useState(user?.state ? `${user.state}` : "");
  const [state, setState] = useState(user?.state || "");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");

  const [addressProofUrl, setAddressProofUrl] = useState("");
  const [addressProofName, setAddressProofName] = useState("");
  const [uploadingAddressProof, setUploadingAddressProof] = useState(false);

  const [selfieUrl, setSelfieUrl] = useState("");
  const [uploadingSelfie, setUploadingSelfie] = useState(false);

  const [idType, setIdType] = useState<
    "nin_slip" | "national_id" | "drivers_license" | "voters_card" | "passport"
  >("nin_slip");
  const [idNumber, setIdNumber] = useState("");
  const [govtIdUrl, setGovtIdUrl] = useState("");
  const [govtIdName, setGovtIdName] = useState("");
  const [uploadingGovtId, setUploadingGovtId] = useState(false);

  // Hidden file input refs
  const addressInputRef = useRef<HTMLInputElement>(null);
  const selfieInputRef = useRef<HTMLInputElement>(null);
  const govtIdInputRef = useRef<HTMLInputElement>(null);

  // Fetch live KYC status & limits
  const { data: kycData, isLoading: fetchingStatus } = useQuery({
    queryKey: ["kyc-status"],
    queryFn: getKycStatus,
  });

  const { mutate: submitKyc, isPending: submittingKyc } = useMutation({
    mutationFn: submitTier3Kyc,
    onSuccess: (res) => {
      toast.success(res?.message || "Tier 3 KYC documents submitted successfully!");
      setShowSubmitForm(false);
      queryClient.invalidateQueries({ queryKey: ["kyc-status"] });
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message || "Failed to submit KYC documents";
      toast.error(msg);
    },
  });

  const handleFileUpload = async (
    file: File,
    type: "address" | "selfie" | "govtId"
  ) => {
    try {
      if (type === "address") setUploadingAddressProof(true);
      if (type === "selfie") setUploadingSelfie(true);
      if (type === "govtId") setUploadingGovtId(true);

      const res = await uploadToImageKit(file);
      if (!res?.url) throw new Error("Upload did not return a valid URL");

      if (type === "address") {
        setAddressProofUrl(res.url);
        setAddressProofName(file.name);
        toast.success("Address proof uploaded!");
      } else if (type === "selfie") {
        setSelfieUrl(res.url);
        toast.success("Facial photo uploaded!");
      } else if (type === "govtId") {
        setGovtIdUrl(res.url);
        setGovtIdName(file.name);
        toast.success("Government ID uploaded!");
      }
    } catch (err: any) {
      toast.error(err?.message || "File upload failed, please try again");
    } finally {
      if (type === "address") setUploadingAddressProof(false);
      if (type === "selfie") setUploadingSelfie(false);
      if (type === "govtId") setUploadingGovtId(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!address.trim()) {
      return toast.error("Please provide your residential address");
    }
    if (!addressProofUrl) {
      return toast.error("Please upload your Proof of Address document");
    }
    if (!selfieUrl) {
      return toast.error("Please upload your facial verification photo (selfie)");
    }
    if (!govtIdUrl) {
      return toast.error("Please upload your valid government ID document");
    }

    const payload: SubmitTier3KycPayload = {
      addressProof: {
        url: addressProofUrl,
        address: address.trim(),
        state: state.trim() || undefined,
        city: city.trim() || undefined,
        postalCode: postalCode.trim() || undefined,
      },
      facialVerification: {
        url: selfieUrl,
      },
      governmentId: {
        idType,
        idNumber: idNumber.trim() || undefined,
        url: govtIdUrl,
      },
    };

    submitKyc(payload);
  };

  const currentTier = kycData?.currentTier || 1;
  const limits = kycData?.limits;
  const tier3Status = kycData?.requirements?.tier3?.status || "not_submitted";
  const rejectionReason = kycData?.requirements?.tier3?.rejectionReason;

  const outflowSpent = limits?.currentDailyOutflow || 0;
  const outflowLimit = limits?.dailyWithdrawalLimit || 100000;
  const outflowPercent = Math.min(100, Math.round((outflowSpent / (outflowLimit || 1)) * 100));

  return (
    <div className="w-full max-w-[780px] mx-auto pb-12 pt-2">
      {/* Top Header */}
      <div className="flex items-center gap-3 mb-6">
        <button
          type="button"
          onClick={() => navigate("/dashboard/settings")}
          className="flex items-center gap-1.5 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-full transition-colors cursor-pointer"
        >
          <ArrowLeft className="size-4" />
          Back to Settings
        </button>
        <div>
          <h1 className="font-display font-bold text-xl text-slate-900">KYC & Transaction Limits</h1>
          <p className="text-xs text-slate-500">View your current tier and upgrade for enhanced limits</p>
        </div>
      </div>

      {fetchingStatus ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <Loader2 className="size-8 text-blue-600 animate-spin" />
          <p className="text-sm text-slate-500 font-medium">Loading KYC status & limits...</p>
        </div>
      ) : (
        <>
          {/* Hero Tier Card */}
          <div className="bg-gradient-to-br from-[#1241C9] via-[#0D34A8] to-[#0A2980] rounded-3xl p-6 mb-6 text-white relative overflow-hidden shadow-md border border-blue-400/20">
            <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-blue-400/10 blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 -ml-12 -mb-12 w-48 h-48 rounded-full bg-indigo-500/10 blur-2xl pointer-events-none" />

            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-200 bg-white/10 px-3 py-1 rounded-full border border-white/15">
                  Current Verification Tier
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-emerald-400/20 text-emerald-300 border border-emerald-400/30">
                  <ShieldCheck className="size-3.5" />
                  Tier {currentTier} Active
                </span>
              </div>

              <h2 className="font-display font-bold text-2xl tracking-tight mb-1">
                {currentTier === 3
                  ? "Tier 3 • Enhanced Limits"
                  : currentTier === 2
                  ? "Tier 2 • Identity Verified"
                  : "Tier 1 • Basic Account"}
              </h2>
              <p className="text-blue-100 text-xs mb-5">
                {currentTier === 3
                  ? "You have unlocked the highest transaction allowance on PayMint."
                  : currentTier === 2
                  ? "Your identity is verified. Submit address, selfie, and ID to unlock Tier 3 limits."
                  : "Basic account limits apply. Add BVN or NIN to upgrade to Tier 2."}
              </p>

              {/* Limits Matrix */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 pt-4 border-t border-white/15">
                <div className="bg-white/10 backdrop-blur-xs rounded-2xl p-3 border border-white/10">
                  <span className="text-[11px] text-blue-200 font-medium">Single Transfer Limit</span>
                  <p className="font-display font-bold text-lg text-white mt-0.5">
                    ₦{formatAmount(limits?.singleWithdrawalLimit || 0)}
                  </p>
                </div>

                <div className="bg-white/10 backdrop-blur-xs rounded-2xl p-3 border border-white/10">
                  <span className="text-[11px] text-blue-200 font-medium">Daily Outflow Limit</span>
                  <p className="font-display font-bold text-lg text-white mt-0.5">
                    ₦{formatAmount(limits?.dailyWithdrawalLimit || 0)}
                  </p>
                </div>

                <div className="col-span-2 md:col-span-1 bg-white/10 backdrop-blur-xs rounded-2xl p-3 border border-white/10">
                  <span className="text-[11px] text-blue-200 font-medium">Remaining Today</span>
                  <p className="font-display font-bold text-lg text-emerald-300 mt-0.5">
                    ₦{formatAmount(limits?.remainingDailyOutflow || 0)}
                  </p>
                </div>
              </div>

              {/* Today's Usage Progress */}
              <div className="mt-4 pt-3">
                <div className="flex justify-between text-[11px] text-blue-200 mb-1.5">
                  <span>Today's Outflow Usage</span>
                  <span>
                    ₦{formatAmount(outflowSpent)} of ₦{formatAmount(outflowLimit)} ({outflowPercent}%)
                  </span>
                </div>
                <div className="w-full bg-white/20 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-emerald-400 h-full rounded-full transition-all duration-500"
                    style={{ width: `${outflowPercent}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Tier Requirements Section */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs mb-6">
            <h3 className="font-display font-bold text-base text-slate-900 mb-4 flex items-center gap-2">
              <span className="size-2 rounded-full bg-blue-600" />
              Verification Tiers Breakdown
            </h3>

            <div className="space-y-4">
              {/* Tier 1 Item */}
              <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="size-8 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="size-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-sm text-slate-800">Tier 1: Basic Account</h4>
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        Completed
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Email verification (₦100,000 daily limit)
                    </p>
                  </div>
                </div>
              </div>

              {/* Tier 2 Item */}
              <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`size-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      currentTier >= 2
                        ? "bg-emerald-100 text-emerald-600"
                        : "bg-amber-100 text-amber-600"
                    }`}
                  >
                    {currentTier >= 2 ? <Check className="size-4" /> : <AlertTriangle className="size-4" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-sm text-slate-800">Tier 2: Identity Verified</h4>
                      {currentTier >= 2 ? (
                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          Verified
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                          Action Required
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      BVN or NIN verification (₦1,000,000 daily limit)
                    </p>
                  </div>
                </div>

                {currentTier < 2 && (
                  <button
                    type="button"
                    onClick={() => navigate("/dashboard/static-account")}
                    className="text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-xl transition-colors cursor-pointer shrink-0"
                  >
                    Verify BVN →
                  </button>
                )}
              </div>

              {/* Tier 3 Item */}
              <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`size-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      currentTier === 3
                        ? "bg-emerald-100 text-emerald-600"
                        : tier3Status === "pending"
                        ? "bg-blue-100 text-blue-600"
                        : tier3Status === "rejected"
                        ? "bg-red-100 text-red-600"
                        : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    {currentTier === 3 ? (
                      <Check className="size-4" />
                    ) : tier3Status === "pending" ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Lock className="size-4" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-sm text-slate-800">Tier 3: Enhanced Limits</h4>
                      {currentTier === 3 ? (
                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          Active
                        </span>
                      ) : tier3Status === "pending" ? (
                        <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                          Under Review
                        </span>
                      ) : tier3Status === "rejected" ? (
                        <span className="text-[10px] font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full border border-red-200">
                          Rejected
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                          Locked
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Proof of Address + Facial Verification + Government ID (₦10,000,000 daily limit)
                    </p>
                  </div>
                </div>

                {currentTier === 2 && tier3Status !== "pending" && (
                  <button
                    type="button"
                    onClick={() => setShowSubmitForm(!showSubmitForm)}
                    className="text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-xl transition-colors cursor-pointer shrink-0"
                  >
                    {showSubmitForm ? "Hide Form" : tier3Status === "rejected" ? "Resubmit →" : "Upgrade →"}
                  </button>
                )}
              </div>
            </div>

            {/* Status Banners */}
            {tier3Status === "pending" && (
              <div className="mt-4 p-4 rounded-2xl bg-blue-50 border border-blue-100 flex items-start gap-3">
                <Info className="size-5 text-blue-600 shrink-0 mt-0.5" />
                <div className="text-xs text-blue-800">
                  <strong>Verification Under Review:</strong> Your Tier 3 documents were submitted successfully and are currently being reviewed by our compliance team. You will be notified once reviewed.
                </div>
              </div>
            )}

            {tier3Status === "rejected" && rejectionReason && (
              <div className="mt-4 p-4 rounded-2xl bg-red-50 border border-red-100 flex items-start gap-3">
                <AlertTriangle className="size-5 text-red-600 shrink-0 mt-0.5" />
                <div className="text-xs text-red-800 flex-1">
                  <strong>Application Rejected:</strong> {rejectionReason}
                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() => setShowSubmitForm(true)}
                      className="font-bold underline cursor-pointer"
                    >
                      Click here to update your documents and resubmit.
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Tier 3 Submission Form (Shown when user wants to upgrade) */}
          {showSubmitForm && currentTier === 2 && (
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
              <div className="mb-6">
                <h3 className="font-display font-bold text-lg text-slate-900">
                  Submit Tier 3 Verification Documents
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Upload all 3 required documents. Files must be clear, uncropped, and up to date.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* 1. Proof of Address */}
                <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="size-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <FileText className="size-4" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm text-slate-800">1. Proof of Address</h4>
                      <p className="text-[11px] text-slate-500">
                        Utility bill, bank statement, or tenancy agreement (max 3 months old)
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Residential Street Address <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="e.g. 15 Marina Street, Victoria Island"
                      className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                      <input
                        type="text"
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        placeholder="e.g. Lagos"
                        className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="e.g. Ikeja"
                        className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Postal Code</label>
                      <input
                        type="text"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder="e.g. 100001"
                        className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  {/* Document Upload */}
                  <div>
                    <input
                      ref={addressInputRef}
                      type="file"
                      accept="image/*,application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload(file, "address");
                      }}
                    />
                    {addressProofUrl ? (
                      <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-emerald-200 text-xs">
                        <div className="flex items-center gap-2 text-emerald-700 font-medium truncate">
                          <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                          <span className="truncate">{addressProofName || "Document Uploaded"}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => addressInputRef.current?.click()}
                          className="text-blue-600 font-semibold hover:underline shrink-0 ml-2 cursor-pointer"
                        >
                          Change
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={uploadingAddressProof}
                        onClick={() => addressInputRef.current?.click()}
                        className="w-full p-4 border-2 border-dashed border-slate-200 hover:border-blue-400 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer bg-white"
                      >
                        {uploadingAddressProof ? (
                          <div className="flex items-center gap-2 text-blue-600 text-xs font-medium">
                            <Loader2 className="size-4 animate-spin" />
                            <span>Uploading document...</span>
                          </div>
                        ) : (
                          <>
                            <UploadCloud className="size-5 text-slate-400" />
                            <span className="text-xs font-medium text-slate-700">
                              Upload Proof of Address Document
                            </span>
                            <span className="text-[10px] text-slate-400">PDF, JPG, PNG up to 10MB</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {/* 2. Facial Verification (Selfie) */}
                <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="size-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                      <Camera className="size-4" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm text-slate-800">2. Facial Verification</h4>
                      <p className="text-[11px] text-slate-500">
                        Take a clear selfie showing your full face with good lighting
                      </p>
                    </div>
                  </div>

                  <div>
                    <input
                      ref={selfieInputRef}
                      type="file"
                      accept="image/*"
                      capture="user"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload(file, "selfie");
                      }}
                    />
                    {selfieUrl ? (
                      <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-emerald-200">
                        <div className="flex items-center gap-3">
                          <img
                            src={selfieUrl}
                            alt="Selfie Preview"
                            className="size-12 rounded-full object-cover border border-slate-200"
                          />
                          <div className="text-xs">
                            <span className="font-medium text-emerald-700 flex items-center gap-1">
                              <CheckCircle2 className="size-3.5 text-emerald-600" />
                              Facial Photo Uploaded
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => selfieInputRef.current?.click()}
                          className="text-xs text-blue-600 font-semibold hover:underline cursor-pointer"
                        >
                          Retake
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={uploadingSelfie}
                        onClick={() => selfieInputRef.current?.click()}
                        className="w-full p-4 border-2 border-dashed border-slate-200 hover:border-amber-400 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer bg-white"
                      >
                        {uploadingSelfie ? (
                          <div className="flex items-center gap-2 text-amber-600 text-xs font-medium">
                            <Loader2 className="size-4 animate-spin" />
                            <span>Uploading selfie...</span>
                          </div>
                        ) : (
                          <>
                            <Camera className="size-5 text-slate-400" />
                            <span className="text-xs font-medium text-slate-700">Take or Upload Selfie Photo</span>
                            <span className="text-[10px] text-slate-400">JPG or PNG with clear frontal view</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {/* 3. Valid Government ID */}
                <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="size-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      <CreditCard className="size-4" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm text-slate-800">3. Valid Government ID</h4>
                      <p className="text-[11px] text-slate-500">
                        Official government-issued identity document
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        ID Document Type <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={idType}
                        onChange={(e) => setIdType(e.target.value as any)}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                        required
                      >
                        <option value="nin_slip">NIN Slip</option>
                        <option value="national_id">National ID Card / e-ID</option>
                        <option value="drivers_license">Driver's License</option>
                        <option value="voters_card">Voter's Card (PVC)</option>
                        <option value="passport">International Passport</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        ID Number (Optional)
                      </label>
                      <input
                        type="text"
                        value={idNumber}
                        onChange={(e) => setIdNumber(e.target.value)}
                        placeholder="e.g. 12345678901"
                        className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  {/* ID Document Upload */}
                  <div>
                    <input
                      ref={govtIdInputRef}
                      type="file"
                      accept="image/*,application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload(file, "govtId");
                      }}
                    />
                    {govtIdUrl ? (
                      <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-emerald-200 text-xs">
                        <div className="flex items-center gap-2 text-emerald-700 font-medium truncate">
                          <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                          <span className="truncate">{govtIdName || "ID Document Uploaded"}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => govtIdInputRef.current?.click()}
                          className="text-blue-600 font-semibold hover:underline shrink-0 ml-2 cursor-pointer"
                        >
                          Change
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={uploadingGovtId}
                        onClick={() => govtIdInputRef.current?.click()}
                        className="w-full p-4 border-2 border-dashed border-slate-200 hover:border-emerald-400 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer bg-white"
                      >
                        {uploadingGovtId ? (
                          <div className="flex items-center gap-2 text-emerald-600 text-xs font-medium">
                            <Loader2 className="size-4 animate-spin" />
                            <span>Uploading ID document...</span>
                          </div>
                        ) : (
                          <>
                            <UploadCloud className="size-5 text-slate-400" />
                            <span className="text-xs font-medium text-slate-700">
                              Upload Government ID Document
                            </span>
                            <span className="text-[10px] text-slate-400">PDF, JPG, PNG up to 10MB</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {/* Submit Action */}
                <div className="pt-2">
                  <CustomButton
                    type="submit"
                    isLoading={submittingKyc}
                    className="w-full py-3.5 text-sm font-semibold rounded-2xl bg-blue-600 text-white hover:bg-blue-700 shadow-md transition-colors"
                  >
                    Submit All 3 Documents for Tier 3 Review
                  </CustomButton>
                </div>
              </form>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default KycSettings;
