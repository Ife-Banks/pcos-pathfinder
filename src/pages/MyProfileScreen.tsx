import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  User,
  Mail,
  Calendar,
  Ruler,
  Scale,
  Activity,
  Settings,
  ChevronRight,
  Shield,
  Bell,
  Building2,
  FlaskConical,
  Smartphone,
  Loader2,
  Heart,
  Lock,
  X,
  Eye,
  EyeOff,
  Pencil,
  Check,
  Hospital,
  Landmark,
  Ambulance,
  HelpCircle,
  MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { settingsService, Device, ProfileData } from "@/services/settingsService";
import { onboardingAPI } from "@/services/onboardingService";
import { directPatientService } from "@/services/directPatientService";
import { dashboardService, UserProfile } from "@/services/dashboardService";
import { checkinService } from "@/services/checkinService";
import { toast } from "@/hooks/use-toast";
import { authAPI } from "@/services/authService";
import { useAuth } from "@/context/AuthContext";
import { useOnboarding } from "@/context/OnboardingContext";

const TEAL = '#00897B';

const ethnicityLabels: Record<string, string> = {
  african: "Black African",
  african_american: "African American",
  asian: "Asian",
  caucasian: "White / Caucasian",
  hispanic: "Hispanic / Latino",
  middle_eastern: "Middle Eastern",
  other: "Other",
  prefer_not_to_say: "Prefer not to say",
};

const nationalityLabels: Record<string, string> = {
  nigerian: "Nigerian",
  ghanaian: "Ghanaian",
  kenyan: "Kenyan",
  ethiopian: "Ethiopian",
  south_african: "South African",
  cameroonian: "Cameroonian",
  senegalese: "Senegalese",
  togolese: "Togolese",
  beninese: "Beninese",
  ugandan: "Ugandan",
  tanzanian: "Tanzanian",
  american: "American (USA)",
  british: "British (UK)",
  canadian: "Canadian",
  indian: "Indian",
  chinese: "Chinese",
  other: "Other",
  prefer_not: "Prefer not to say",
};



const getBmiStatus = (bmi: number | null) => {
  if (bmi === null) return { label: "Unknown", bg: "bg-gray-100", text: "text-gray-500" };
  if (bmi < 18.5) return { label: "Underweight", bg: "bg-amber-100", text: "text-amber-700" };
  if (bmi < 25) return { label: "Normal", bg: "bg-green-100", text: "text-green-700" };
  if (bmi < 30) return { label: "Overweight", bg: "bg-orange-100", text: "text-orange-700" };
  return { label: "Obese", bg: "bg-red-100", text: "text-red-700" };
};

const CompletenessRing = ({ percent }: { percent: number }) => {
  const circumference = 2 * Math.PI * 36;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <div className="relative h-24 w-24">
      <svg viewBox="0 0 80 80" className="w-full h-full -rotate-90">
        <circle cx="40" cy="40" r="36" fill="none" stroke="#E5E7EB" strokeWidth="6" />
        <motion.circle
          cx="40" cy="40" r="36"
          fill="none"
          stroke={TEAL}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: "easeOut", delay: 0.3 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-bold font-display text-gray-900">{percent}%</span>
        <span className="text-[10px] text-gray-500">Complete</span>
      </div>
    </div>
  );
};

const MyProfileScreen = () => {
  const navigate = useNavigate();
  const { logout, refreshUser } = useAuth();
  const { profile: onboardingProfile } = useOnboarding();
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [todayStatus, setTodayStatus] = useState<{ completeness_pct: number } | null>(null);
  const [hccDetail, setHccDetail] = useState<{ name: string; lga?: string | null } | null>(null);
  const [fmcDetail, setFmcDetail] = useState<{ name: string } | null>(null);
  const [isDirectPatient, setIsDirectPatient] = useState(false);
  const [emergencyPicks, setEmergencyPicks] = useState<
    { name: string; level?: string; state?: string; lga?: string; priority: number }[]
  >([]);

  // Change password modal state
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  // Profile editing state
  const [editingProfile, setEditingProfile] = useState(false);
  const [showDemographics, setShowDemographics] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [editForm, setEditForm] = useState({
    full_name: "",
    gender: "",
    nationality: "",
    ethnicity: "",
    phone_number: "",
    date_of_birth: "",
    height_cm: "",
    weight_kg: "",
    blood_group: "",
    genotype: "",
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [profileRes, profileDataRes, devicesRes, todayRes, onboardingRes, directStatusRes] = await Promise.allSettled([
        dashboardService.getUserProfile(),
        settingsService.getProfile(),
        settingsService.getDevices(),
        checkinService.getTodayStatus(),
        onboardingAPI.getProfile(),
        directPatientService.getStatus(),
      ]);

      if (profileRes.status === 'fulfilled') setUserProfile(profileRes.value.data);
      if (profileDataRes.status === 'fulfilled') setProfileData(profileDataRes.value.data);
      if (devicesRes.status === 'fulfilled') setDevices(devicesRes.value.data);
      if (todayRes.status === 'fulfilled') setTodayStatus(todayRes.value.data);
      if (onboardingRes.status === 'fulfilled') {
        const data = onboardingRes.value?.data ?? {};
        setHccDetail(data.registered_hcc_detail ?? null);
        setFmcDetail(data.escalation_fmc_detail ?? null);
      }
      if (directStatusRes.status === 'fulfilled') {
        const statusPayload = (directStatusRes.value as any)?.data ?? directStatusRes.value;
        const isDirect = Boolean(statusPayload?.is_direct);
        setIsDirectPatient(isDirect);
        if (isDirect) {
          try {
            const res: any = await directPatientService.getEmergencyHospitals();
            const list: any[] = Array.isArray(res?.data) ? res.data : (res?.data?.picks ?? res?.picks ?? []);
            setEmergencyPicks(
              [...list]
                .sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0))
                .map((p) => ({
                  name: p.hospital_name ?? p.hospital?.name ?? 'Hospital',
                  level: p.hospital_level ?? p.hospital?.level,
                  state: p.hospital_state ?? p.hospital?.state,
                  lga: p.hospital_lga ?? p.hospital?.lga,
                  priority: p.priority ?? 0,
                }))
            );
          } catch {
            setEmergencyPicks([]);
          }
        }
      }
    } catch (err: any) {
      if (err?.status === 401) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        navigate('/login');
        return;
      }
      toast({ title: 'Error', description: 'Unable to load profile', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await logout();
    } catch { /* ignore */ }
    navigate('/login');
    setSigningOut(false);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");

    if (!oldPassword) {
      setPasswordError("Current password is required");
      return;
    }
    if (!newPassword) {
      setPasswordError("New password is required");
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match");
      return;
    }

    setChangingPassword(true);
    try {
      await authAPI.changePassword({
        old_password: oldPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      toast({ title: "Password changed", description: "Your password has been updated." });
      setShowPasswordModal(false);
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setPasswordError(err?.message || "Failed to change password. Check your current password.");
    } finally {
      setChangingPassword(false);
    }
  };

  const startEditProfile = () => {
    setEditForm({
      full_name: userProfile?.full_name || "",
      gender: profileData?.gender || "",
      nationality: profileData?.nationality || "",
      ethnicity: profileData?.ethnicity || "",
      phone_number: profileData?.phone_number || "",
      date_of_birth: profileData?.date_of_birth || "",
      height_cm: profileData?.height_cm?.toString() || "",
      weight_kg: profileData?.weight_kg?.toString() || "",
      blood_group: profileData?.blood_group || "",
      genotype: profileData?.genotype || "",
    });
    setEditingProfile(true);
  };

  const cancelEditProfile = () => {
    setEditingProfile(false);
    setEditForm({
      full_name: "", gender: "", nationality: "", ethnicity: "",
      phone_number: "", date_of_birth: "", height_cm: "", weight_kg: "",
      blood_group: "", genotype: "",
    });
  };

  const saveEditProfile = async () => {
    setSavingProfile(true);
    try {
      const payload: Record<string, any> = {};
      const fullName = editForm.full_name.trim();
      if (editForm.gender) payload.gender = editForm.gender;
      if (editForm.nationality) payload.nationality = editForm.nationality;
      if (editForm.ethnicity) payload.ethnicity = editForm.ethnicity;
      if (editForm.phone_number) payload.phone_number = editForm.phone_number;
      if (editForm.date_of_birth) payload.date_of_birth = editForm.date_of_birth;
      if (editForm.height_cm) payload.height_cm = parseFloat(editForm.height_cm);
      if (editForm.weight_kg) payload.weight_kg = parseFloat(editForm.weight_kg);
      if (editForm.blood_group) payload.blood_group = editForm.blood_group;
      if (editForm.genotype) payload.genotype = editForm.genotype;
      // full_name lives on the User record (/auth/me/), not OnboardingProfile —
      // sending it to /onboarding/profile/update/ writes a stale duplicate that
      // auth/me never sees. Split the writes so both stores stay correct.
      if (fullName) await authAPI.updateMe({ full_name: fullName });
      if (Object.keys(payload).length > 0) {
        await settingsService.updateProfile(payload);
      }
      await refreshUser();
      toast({ title: "Profile updated", description: "Your profile has been saved." });
      setEditingProfile(false);
      await fetchData();
    } catch (err: any) {
      toast({ title: "Error", description: err?.message || "Failed to update profile", variant: "destructive" });
    } finally {
      setSavingProfile(false);
    }
  };

  const initials = userProfile?.full_name?.charAt(0)?.toUpperCase() ?? 'U';
  const memberSince = userProfile?.date_joined
    ? new Date(userProfile.date_joined).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : '';

  const computedBmi = profileData?.height_cm && profileData?.weight_kg && profileData?.height_cm > 0
    ? parseFloat((profileData.weight_kg / Math.pow(profileData.height_cm / 100, 2)).toFixed(1))
    : profileData?.bmi ?? null;
  const bmiStatus = getBmiStatus(computedBmi);

  const profileCompleteness = profileData?.onboarding_completed ? 100 : Math.round((profileData?.onboarding_step ?? 0) / 7 * 100);
  const hasConnectedDevice = devices.some(d => d.is_active);
  const hasRecentSync = devices.some(d => {
    if (!d.last_synced_at) return false;
    return Date.now() - new Date(d.last_synced_at).getTime() < 86400000;
  });
  const wearableCompleteness = hasConnectedDevice ? (hasRecentSync ? 100 : 50) : 0;
  const checkinCompleteness = todayStatus ? 100 : 0;
  const clinicalCompleteness = profileData?.clinical_data_pct ?? 50;
  const overall = Math.round((profileCompleteness + clinicalCompleteness + wearableCompleteness + checkinCompleteness) / 4);

  const quickLinks = [
    { icon: Bell, label: "Notification Settings", route: "/settings/notifications", description: "Reminders & alert preferences" },
    { icon: Shield, label: "Privacy & Data", route: "/settings/privacy", description: "Manage privacy and data sharing" },
    { icon: Smartphone, label: "Connected Devices", route: "/settings/devices", description: "Manage your wearables" },
  ];

  const accountLinks = [
    {
      icon: User,
      label: "Edit Profile",
      description: userProfile?.full_name || "Update your personal details",
      onClick: () => {
        setShowDemographics(true);
        startEditProfile();
        document.getElementById("patient-demographics")?.scrollIntoView({ behavior: "smooth", block: "start" });
      },
    },
    {
      icon: Lock,
      label: "Change Password",
      description: "Update your account password",
      onClick: () => setShowPasswordModal(true),
    },
  ];

  const categories = [
    { label: "Profile Info", percent: profileCompleteness, color: "bg-green-500" },
    { label: "Clinical Data", percent: clinicalCompleteness, color: "bg-blue-500" },
    { label: "Wearable Sync", percent: wearableCompleteness, color: "bg-blue-400" },
    { label: "Check-ins", percent: checkinCompleteness, color: "bg-amber-500" },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-gray-200 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-1.5 rounded-lg hover:bg-teal-500   flex items-center gap-2 " >
          <ArrowLeft className="w-5 h-5 text-gray-700" />
          <h1 className="font-display text-lg text-gray-900">Back</h1>
        </button>
        <h1 className="font-display text-lg font-bold text-gray-900 flex-1">My Profile</h1>
        
        <button onClick={() => navigate("/settings/notifications")} className="p-1.5 rounded-lg hover:bg-gray-100">
          <Settings className="w-5 h-5" style={{ color: TEAL }} />
        </button>
      </header>

      <div className="p-4 space-y-4">
        {loading ? (
          <>
            <div className="bg-white rounded-2xl border border-gray-200 p-4 animate-pulse">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 bg-gray-200 rounded-full" />
                <div className="flex-1">
                  <div className="h-5 bg-gray-200 rounded w-2/3 mb-2" />
                  <div className="h-4 bg-gray-200 rounded w-1/2" />
                </div>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-gray-200 p-4 animate-pulse">
              <div className="grid grid-cols-2 gap-4">
                {[1, 2, 3, 4].map(i => <div key={i} className="h-12 bg-gray-100 rounded-lg" />)}
              </div>
            </div>
          </>
        ) : (
          <>
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="border border-gray-200">
                <CardContent className="pt-6 pb-4">
                  <div className="flex items-center gap-4">
                    <Avatar className="h-16 w-16 border-2" style={{ borderColor: TEAL }}>
                      <AvatarImage src={userProfile?.avatar_url ?? undefined} alt={userProfile?.full_name} />
                      <AvatarFallback className="text-white text-xl font-bold font-display" style={{ backgroundColor: TEAL }}>
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <h2 className="font-display font-bold text-gray-900 text-lg">{userProfile?.full_name ?? 'User'}</h2>
                      {userProfile?.unique_id && (
                        <p className="text-sm text-teal-600 font-medium">{userProfile.unique_id}</p>
                      )}
                      <p className="text-sm text-gray-500 flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5" />
                        {userProfile?.email ?? ''}
                      </p>
                      {memberSince && (
                        <p className="text-xs text-gray-500 mt-1">Member since {memberSince}</p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {((hccDetail?.name || fmcDetail?.name) || (isDirectPatient && emergencyPicks.length > 0)) && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
                <Card className="border border-gray-200">
                  <CardContent className="p-4">
                    <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3">
                      {isDirectPatient && !hccDetail?.name && !fmcDetail?.name ? 'Emergency Hospitals' : 'Health Centre'}
                    </p>
                    {hccDetail?.name && (
                      <div className="flex items-center gap-3 mb-2">
                        <div className="h-8 w-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#E8F5E9' }}>
                          <Hospital className="h-4 w-4" style={{ color: '#2E7D32' }} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-gray-400">Your PHC</p>
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {hccDetail.name}{hccDetail.lga ? ` · ${hccDetail.lga}` : ''}
                          </p>
                        </div>
                      </div>
                    )}
                    {fmcDetail?.name && (
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#E3F2FD' }}>
                          <Landmark className="h-4 w-4" style={{ color: '#1565C0' }} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-gray-400">Specialist Centre</p>
                          <p className="text-sm font-medium text-gray-900 truncate">{fmcDetail.name}</p>
                        </div>
                      </div>
                    )}
                    {isDirectPatient && !hccDetail?.name && !fmcDetail?.name &&
                      emergencyPicks.map((pick) => (
                        <div key={pick.priority} className="flex items-center gap-3 mb-2 last:mb-0">
                          <div className="h-8 w-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#FFF3E0' }}>
                            <Ambulance className="h-4 w-4" style={{ color: '#E65100' }} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-gray-400">
                              Emergency Hospital{emergencyPicks.length > 1 ? ` · #${pick.priority}` : ''}
                            </p>
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {pick.name}{pick.state ? ` · ${pick.state}` : ''}
                            </p>
                          </div>
                        </div>
                      ))}
                    <button
                      onClick={() => navigate("/onboarding/step/7")}
                      className="mt-3 ml-auto flex items-center gap-1 text-xs font-medium"
                      style={{ color: TEAL }}
                    >
                      Manage health centre <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <h3 className="font-display font-semibold text-xs text-gray-400 uppercase tracking-wider mb-3">
                Account
              </h3>
              <Card className="border border-gray-200">
                <CardContent className="p-0 divide-y divide-gray-100">
                  {accountLinks.map((link) => (
                    <button
                      key={link.label}
                      type="button"
                      onClick={link.onClick}
                      className="w-full flex items-center gap-3 p-4 text-left hover:bg-gray-50 transition-colors"
                    >
                      <div className="h-11 w-11 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
                        <link.icon className="h-5 w-5 text-blue-700" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-display font-semibold text-sm text-gray-900">{link.label}</p>
                        <p className="text-xs text-gray-500 mt-0.5 truncate">{link.description}</p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-gray-500 shrink-0" />
                    </button>
                  ))}
                </CardContent>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <h3 className="font-display font-semibold text-xs text-gray-400 uppercase tracking-wider mb-3">
                Health Data
              </h3>
              <Card className="border border-gray-200">
                <button
                  type="button"
                  onClick={() => navigate("/onboarding/step/7a")}
                  className="w-full flex items-center gap-3 p-4 text-left border-b border-gray-100 hover:bg-gray-50 transition-colors"
                >
                  <div className="h-11 w-11 rounded-xl bg-green-50 flex items-center justify-center shrink-0">
                    <Building2 className="h-5 w-5 text-green-700" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display font-semibold text-sm text-gray-900">Health Centre</p>
                    <p className="text-xs text-gray-500 mt-0.5 truncate">
                      {onboardingProfile?.registered_hcc_detail?.name || "Manage your health centre"}
                    </p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-gray-500 shrink-0" />
                </button>
                <button
                  type="button"
                  aria-expanded={showDemographics}
                  id="patient-demographics"
                  onClick={() => setShowDemographics(open => !open)}
                  className="w-full flex items-center gap-3 p-4 text-left hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                >
                  <div className="h-11 w-11 rounded-xl bg-teal-50 flex items-center justify-center shrink-0">
                    <User className="h-5 w-5" style={{ color: TEAL }} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display font-semibold text-sm text-gray-900">Demographics</p>
                    <p className="text-xs text-gray-500 mt-0.5">Ethnicity, nationality, blood group, genotype and physical details</p>
                  </div>
                  <ChevronRight className={`h-5 w-5 text-gray-500 transition-transform ${showDemographics ? 'rotate-90' : ''}`} />
                </button>
                {!showDemographics && (
                  <div className="px-4 pb-4">
                    <dl className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-4">
                      {[
                        { label: "Ethnicity", value: profileData?.ethnicity, labels: ethnicityLabels },
                        { label: "Nationality", value: profileData?.nationality, labels: nationalityLabels },
                        { label: "Blood Group", value: profileData?.blood_group },
                        { label: "Genotype", value: profileData?.genotype },
                      ].map(({ label, value, labels }) => (
                        <div key={label} className="min-w-0">
                          <dt className="text-xs text-gray-500">{label}</dt>
                          <dd className="mt-1 text-sm font-semibold text-gray-900 break-words">
                            {value?.trim() ? (labels?.[value.toLowerCase()] || value) : "Not set"}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    <button type="button" onClick={() => { setShowDemographics(true); startEditProfile(); }} className="mt-3 text-sm font-medium text-teal-700">
                      Edit demographics
                    </button>
                  </div>
                )}
                {showDemographics && (
                  <div className="border-t border-gray-100">
                    <div className="flex justify-end px-4 pt-3">
                      {!editingProfile ? (
                        <button onClick={startEditProfile} className="flex items-center gap-1 text-xs font-medium" style={{ color: TEAL }}>
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button onClick={cancelEditProfile} className="text-xs text-gray-500 hover:text-gray-700">Cancel</button>
                          <button onClick={saveEditProfile} disabled={savingProfile} className="flex items-center gap-1 text-xs font-medium text-white px-2.5 py-1 rounded-lg" style={{ backgroundColor: TEAL }}>
                            {savingProfile ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} Save
                          </button>
                        </div>
                      )}
                    </div>
                    <CardContent className="p-4 pt-3">
                  {editingProfile ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-xs">Full Name</Label>
                          <Input value={editForm.full_name} onChange={e => setEditForm(p => ({ ...p, full_name: e.target.value }))} className="h-9 text-sm" />
                        </div>
                        <div>
                          <Label className="text-xs">Phone Number</Label>
                          <Input value={editForm.phone_number} onChange={e => setEditForm(p => ({ ...p, phone_number: e.target.value }))} placeholder="+234..." className="h-9 text-sm" />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-xs">Date of Birth</Label>
                          <Input type="date" value={editForm.date_of_birth} onChange={e => setEditForm(p => ({ ...p, date_of_birth: e.target.value }))} className="h-9 text-sm" />
                        </div>
                        <div>
                          <Label className="text-xs">Gender</Label>
                          <select value={editForm.gender} onChange={e => setEditForm(p => ({ ...p, gender: e.target.value }))} className="w-full h-9 px-3 border rounded-lg text-sm bg-white">
                            <option value="">Select</option>
                            <option value="female">Female</option>
                            <option value="male">Male</option>
                          </select>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-xs">Nationality</Label>
                          <select value={editForm.nationality} onChange={e => setEditForm(p => ({ ...p, nationality: e.target.value }))} className="w-full h-9 px-3 border rounded-lg text-sm bg-white">
                            <option value="">Select</option>
                            {Object.entries(nationalityLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                          </select>
                        </div>
                        <div>
                          <Label className="text-xs">Ethnicity</Label>
                          <select value={editForm.ethnicity} onChange={e => setEditForm(p => ({ ...p, ethnicity: e.target.value }))} className="w-full h-9 px-3 border rounded-lg text-sm bg-white">
                            <option value="">Select</option>
                            {Object.entries(ethnicityLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                          </select>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-xs">Height (cm)</Label>
                          <Input type="number" value={editForm.height_cm} onChange={e => setEditForm(p => ({ ...p, height_cm: e.target.value }))} placeholder="e.g. 165" className="h-9 text-sm" />
                        </div>
                        <div>
                          <Label className="text-xs">Weight (kg)</Label>
                          <Input type="number" value={editForm.weight_kg} onChange={e => setEditForm(p => ({ ...p, weight_kg: e.target.value }))} placeholder="e.g. 62" className="h-9 text-sm" />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label className="text-xs">Blood Group</Label>
                          <select value={editForm.blood_group} onChange={e => setEditForm(p => ({ ...p, blood_group: e.target.value }))} className="w-full h-9 px-3 border rounded-lg text-sm bg-white">
                            <option value="">Select</option>
                            {["A+","A-","B+","B-","AB+","AB-","O+","O-"].map(g => <option key={g} value={g}>{g}</option>)}
                          </select>
                        </div>
                        <div>
                          <Label className="text-xs">Genotype</Label>
                          <select value={editForm.genotype} onChange={e => setEditForm(p => ({ ...p, genotype: e.target.value }))} className="w-full h-9 px-3 border rounded-lg text-sm bg-white">
                            <option value="">Select</option>
                            {["AA","AS","AC","SS","SC"].map(g => <option key={g} value={g}>{g}</option>)}
                          </select>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-4">
                        {[
                          { icon: Calendar, label: "Age", value: profileData?.age ? `${profileData.age} years` : "Not set" },
                          {
                            icon: Heart,
                            label: "Gender",
                            value: profileData?.gender
                              ? profileData.gender.charAt(0).toUpperCase() + profileData.gender.slice(1)
                              : "Not set"
                          },
                          { icon: User, label: "Nationality", value: profileData?.nationality ? (nationalityLabels[profileData.nationality] || profileData.nationality) : "Not set" },
                          { icon: User, label: "Ethnicity", value: profileData?.ethnicity ? (ethnicityLabels[profileData.ethnicity] || profileData.ethnicity) : "Not set" },
                          { icon: Ruler, label: "Height", value: profileData?.height_cm ? `${profileData.height_cm} cm` : "Not set" },
                          { icon: Scale, label: "Weight", value: profileData?.weight_kg ? `${profileData.weight_kg} kg` : "Not set" },
                        ].map((item) => (
                          <div key={item.label} className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-lg bg-gray-100 flex items-center justify-center">
                              <item.icon className="h-4 w-4" style={{ color: TEAL }} />
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">{item.label}</p>
                              <p className="font-display font-semibold text-sm text-gray-900">{item.value}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Activity className="h-4 w-4" style={{ color: TEAL }} />
                          <span className="text-sm text-gray-500">BMI</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-display font-bold text-gray-900">{computedBmi ?? '—'}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${bmiStatus.bg} ${bmiStatus.text}`}>
                            {bmiStatus.label}
                          </span>
                        </div>
                      </div>
                      <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs text-gray-500">Blood Group</p>
                          <p className="font-display font-semibold text-sm text-gray-900">{profileData?.blood_group || "Not set"}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">Genotype</p>
                          <p className="font-display font-semibold text-sm text-gray-900">{profileData?.genotype || "Not set"}</p>
                        </div>
                      </div>
                    </>
                  )}
                    </CardContent>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => navigate("/lab-results")}
                  className="w-full flex items-center gap-3 p-4 text-left border-t border-gray-100 hover:bg-gray-50 transition-colors"
                >
                  <div className="h-11 w-11 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
                    <FlaskConical className="h-5 w-5 text-blue-700" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display font-semibold text-sm text-gray-900">Lab Uploads</p>
                    <p className="text-xs text-gray-500 mt-0.5">Upload and view lab results</p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-gray-500 shrink-0" />
                </button>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <h3 className="font-display font-semibold text-xs text-gray-400 uppercase tracking-wider mb-3">
                Data Completeness Overview
              </h3>
              <Card className="border border-gray-200">
                <CardContent className="p-4">
                  <div className="flex items-center gap-6">
                    <CompletenessRing percent={overall} />
                    <div className="flex-1 space-y-2.5">
                      {categories.map((cat, i) => (
                        <div key={cat.label}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-gray-500">{cat.label}</span>
                            <span className="text-xs font-semibold text-gray-900">{cat.percent}%</span>
                          </div>
                          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <motion.div
                              className={`h-full rounded-full ${cat.color}`}
                              initial={{ width: 0 }}
                              animate={{ width: `${cat.percent}%` }}
                              transition={{ delay: 0.4 + i * 0.1, duration: 0.5 }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22 }}>
              <h3 className="font-display font-semibold text-xs text-gray-400 uppercase tracking-wider mb-3">
                Health Data
              </h3>
              <Card className="border border-gray-200">
                <CardContent className="p-0 divide-y divide-gray-100">
                  <button
                    onClick={() => navigate("/lab-results")}
                    className="w-full flex items-center gap-4 p-4 hover:bg-gray-50 transition-colors text-left"
                  >
                    <FlaskConical className="h-5 w-5 text-gray-400" />
                    <span className="flex-1 font-display font-medium text-gray-900 text-sm">Lab Uploads</span>
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                  </button>
                  {profileData?.gender !== 'male' && (
                    <button
                      onClick={() => navigate("/cycle-history")}
                      className="w-full flex items-center gap-4 p-4 hover:bg-gray-50 transition-colors text-left"
                    >
                      <Calendar className="h-5 w-5 text-gray-400" />
                      <span className="flex-1 font-display font-medium text-gray-900 text-sm">Cycle History</span>
                      <ChevronRight className="h-4 w-4 text-gray-400" />
                    </button>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
              <h3 className="font-display font-semibold text-xs text-gray-400 uppercase tracking-wider mb-3">
                Preferences
              </h3>
              <Card className="border border-gray-200">
                <CardContent className="p-0 divide-y divide-gray-100">
                  {quickLinks.map((link) => (
                    <button
                      key={link.label}
                      type="button"
                      onClick={() => navigate(link.route)}
                      className="w-full flex items-center gap-3 p-4 hover:bg-gray-50 transition-colors text-left"
                    >
                      <div className="h-11 w-11 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
                        <link.icon className="h-5 w-5 text-amber-700" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-display font-semibold text-sm text-gray-900">{link.label}</p>
                        {link.description && <p className="text-xs text-gray-500 mt-0.5 truncate">{link.description}</p>}
                      </div>
                      <ChevronRight className="h-5 w-5 text-gray-500 shrink-0" />
                    </button>
                  ))}
                </CardContent>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28 }}>
              <h3 className="font-display font-semibold text-xs text-gray-400 uppercase tracking-wider mb-3">
                Support
              </h3>
              <Card className="border border-gray-200">
                <CardContent className="p-0 divide-y divide-gray-100">
                  <button
                    onClick={() => navigate("/faq")}
                    className="w-full flex items-center gap-4 p-4 hover:bg-gray-50 transition-colors text-left"
                  >
                    <HelpCircle className="h-5 w-5 text-gray-400" />
                    <span className="flex-1 font-display font-medium text-gray-900 text-sm">Help & FAQ</span>
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                  </button>
                  <button
                    onClick={() => navigate("/contact")}
                    className="w-full flex items-center gap-4 p-4 hover:bg-gray-50 transition-colors text-left"
                  >
                    <MessageSquare className="h-5 w-5 text-gray-400" />
                    <span className="flex-1 font-display font-medium text-gray-900 text-sm">Send Feedback</span>
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                  </button>
                </CardContent>
              </Card>
            </motion.div>

            {/* Change Password Modal */}
            <AnimatePresence>
              {showPasswordModal && (
                <>
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
                    onClick={() => setShowPasswordModal(false)}
                  />
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="fixed inset-0 z-50 flex items-center justify-center p-4"
                  >
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-semibold text-gray-900">Change Password</h2>
                        <button
                          onClick={() => setShowPasswordModal(false)}
                          className="p-1 rounded-full hover:bg-gray-100"
                        >
                          <X className="h-5 w-5 text-gray-500" />
                        </button>
                      </div>

                      <form onSubmit={handleChangePassword} className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Current Password
                          </label>
                          <div className="relative">
                            <input
                              type={showOldPassword ? "text" : "password"}
                              value={oldPassword}
                              onChange={(e) => setOldPassword(e.target.value)}
                              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                              placeholder="Enter current password"
                            />
                            <button
                              type="button"
                              onClick={() => setShowOldPassword(!showOldPassword)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                            >
                              {showOldPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            New Password
                          </label>
                          <div className="relative">
                            <input
                              type={showNewPassword ? "text" : "password"}
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                              placeholder="Min. 8 characters"
                            />
                            <button
                              type="button"
                              onClick={() => setShowNewPassword(!showNewPassword)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                            >
                              {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Confirm New Password
                          </label>
                          <input
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                            placeholder="Re-enter new password"
                          />
                        </div>

                        {passwordError && (
                          <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">
                            {passwordError}
                          </p>
                        )}

                        <div className="flex gap-3 pt-2">
                          <button
                            type="button"
                            onClick={() => setShowPasswordModal(false)}
                            className="flex-1 px-4 py-2.5 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={changingPassword}
                            className="flex-1 px-4 py-2.5 bg-teal-600 text-white rounded-lg text-sm font-medium hover:bg-teal-700 disabled:opacity-50"
                          >
                            {changingPassword ? (
                              <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                            ) : (
                              "Change Password"
                            )}
                          </button>
                        </div>
                      </form>
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full text-red-600 border-red-200 hover:bg-red-50"
                    disabled={signingOut}
                  >
                    {signingOut ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                    Sign Out
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Log out?</AlertDialogTitle>
                    <AlertDialogDescription>
                      You will need to sign in again to access your health data.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      className="bg-red-600 hover:bg-red-700"
                      onClick={handleSignOut}
                    >
                      Log out
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </motion.div>
          </>
        )}
      </div>
    </div>
  );
};

export default MyProfileScreen;
