import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Outlet, Navigate, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/context/AuthContext";
import { AuthProvider } from "@/context/AuthContext";
import { OnboardingProvider } from "@/context/OnboardingContext";
// import { Outlet, Navigate } from "react-router-dom";
import { NotificationProvider } from "@/context/NotificationContext";
import { ToastProvider, ToastContainer } from "@/context/ToastContext";
import SplashScreen from "./pages/SplashScreen";
import WelcomeScreen from "./pages/WelcomeScreen";
import SignUpScreen from "./pages/SignUpScreen";
import LoginScreen from "./pages/LoginScreen";
import ForgotPasswordScreen from "./pages/ForgotPasswordScreen";
import ResetPasswordScreen from "./pages/ResetPasswordScreen";
import VerifyEmailScreen from "./pages/VerifyEmailScreen";
import ChangePasswordScreen from "./pages/ChangePasswordScreen";
// Clinician screens
import ClinicianLoginScreen from "./pages/clinician/ClinicianLoginScreen";
import ClinicianRegistrationScreen from "./pages/clinician/ClinicianRegistrationScreen";
import ClinicianPendingVerificationScreen from "./pages/clinician/ClinicianPendingVerificationScreen";
import ClinicianDashboardScreen from "./pages/clinician/ClinicianDashboardScreen";
import ClinicianPatientDetailScreen from "./pages/clinician/ClinicianPatientDetailScreen";
import ClinicianTreatmentPlansScreen from "./pages/clinician/ClinicianTreatmentPlansScreen";
import ClinicianPrescriptionsScreen from "./pages/clinician/ClinicianPrescriptionsScreen";
import ClinicianPatientPrescriptionsScreen from "./pages/clinician/ClinicianPatientPrescriptionsScreen";
import ClinicianCommunicationScreen from "./pages/clinician/ClinicianCommunicationScreen";
import ClinicianAnalyticsScreen from "./pages/clinician/ClinicianAnalyticsScreen";
import ClinicianProfileSettingsScreen from "./pages/clinician/ClinicianProfileSettingsScreen";
import ClinicianOnboardingScreen from "./pages/clinician/ClinicianOnboardingScreen";
import ClinicianLayout from "./components/layout/ClinicianLayout";
// FMC screens
import FMCStaffLoginScreen from "./pages/fmc/FMCStaffLoginScreen";
import FMCMajorRiskDashboardScreen from "./pages/fmc/FMCMajorRiskDashboardScreen";
import FMCProfileSettingsScreen from "./pages/fmc/FMCProfileSettingsScreen";
import FMCAnalyticsScreen from "./pages/fmc/FMCAnalyticsScreen";
import FMCAlertsScreen from "./pages/fmc/FMCAlertsScreen";
import FMCDischargeScreen from "./pages/fmc/FMCDischargeScreen";
import PHCStaffManagementScreen from "./pages/phc/PHCStaffManagementScreen";
import PHCClinicianManagementScreen from "./pages/phc/PHCClinicianManagementScreen";
// PHC screens
import PHCStaffLoginScreen from "./pages/phc/PHCStaffLoginScreen";
// STH screens
import STHStaffLoginScreen from "./pages/sth/STHStaffLoginScreen";
// STTH screens
import STTHStaffLoginScreen from "./pages/stth/STTHStaffLoginScreen";
import RegisterPatientScreen from "./pages/shared/RegisterPatientScreen";
import PatientsListScreen from "./pages/shared/PatientsListScreen";
import FMCPatientsListScreen from "./pages/fmc/FMCPatientsListScreen";
// FTH screens
import FTHStaffLoginScreen from "./pages/fth/FTHStaffLoginScreen";
// HMO screens
import HMOStaffLoginScreen from "./pages/hmo/HMOStaffLoginScreen";
// Clinic screens
import ClinicStaffLoginScreen from "./pages/clinic/ClinicStaffLoginScreen";
// Private Hospital screens
import PrivateHospitalLoginScreen from "./pages/pvt/PrivateHospitalLoginScreen";
// Private Teaching Hospital screens
import PrivateTeachingHospitalLoginScreen from "./pages/ptth/PrivateTeachingHospitalLoginScreen";
import PHCMinorRiskDashboardScreen from "./pages/phc/PHCMinorRiskDashboardScreen";
// Layouts
import STHLayout from "./components/layout/STHLayout";
import STTHLayout from "./components/layout/STTHLayout";
import FTHLayout from "./components/layout/FTHLayout";
import HmoLayout from "./components/layout/HMOLayout";
import ClinicLayout from "./components/layout/ClinicLayout";
import PVTLayout from "./components/layout/PVTLayout";
import PTTHLayout from "./components/layout/PTTHLayout";
// Dashboard screens
import STHDashboardScreen from "./pages/sth/STHDashboardScreen";
import STTHDashboardScreen from "./pages/stth/STTHDashboardScreen";
import FTHDashboardScreen from "./pages/fth/FTHDashboardScreen";
import HMODashboardScreen from "./pages/hmo/HMODashboardScreen";
import ClinicDashboardScreen from "./pages/clinic/ClinicDashboardScreen";
import ClinicStaffManagementScreen from "./pages/clinic/ClinicStaffManagementScreen";
import ClinicClinicianManagementScreen from "./pages/clinic/ClinicClinicianManagementScreen";
import ClinicRecordsScreen from "./pages/clinic/ClinicRecordsScreen";
import ClinicWalkInRegistrationScreen from "./pages/clinic/ClinicWalkInRegistrationScreen";
import ClinicConsultationScreen from "./pages/clinic/ClinicConsultationScreen";
import ClinicPrescriptionsScreen from "./pages/clinic/ClinicPrescriptionsScreen";
import ClinicAnalyticsScreen from "./pages/clinic/ClinicAnalyticsScreen";
import ClinicProfileScreen from "./pages/clinic/ClinicProfileScreen";
import PVTDashboardScreen from "./pages/pvt/PVTDashboardScreen";
import PTTHDashboardScreen from "./pages/ptth/PTTHDashboardScreen";
// Admin imports
import AdminLayout from "./components/layout/AdminLayout";
import AdminLoginScreen from "./pages/admin/AdminLoginScreen";
import AdminDashboardScreen from "./pages/admin/AdminDashboardScreen";
import AdminUsersScreen from "./pages/admin/AdminUsersScreen";
import AdminUserDetailScreen from "./pages/admin/AdminUserDetailScreen";
import AdminAddUserScreen from "./pages/admin/AdminAddUserScreen";
import AdminFacilitiesScreen from "./pages/admin/AdminFacilitiesScreen";

import AdminFacilityDetailScreen from "./pages/admin/AdminFacilityDetailScreen";
import AdminStaffScreen from "./pages/admin/AdminStaffScreen";
import AdminCheckInsScreen from "./pages/admin/AdminCheckInsScreen";
import AdminOnboardingsScreen from "./pages/admin/AdminOnboardingsScreen";
import AdminDatabaseScreen from "./pages/admin/AdminDatabaseScreen";
import AdminAnalyticsScreen from "./pages/admin/AdminAnalyticsScreen";
import AdminLogsScreen from "./pages/admin/AdminLogsScreen";
import AdminHealthScreen from "./pages/admin/AdminHealthScreen";
import AdminAlertsScreen from "./pages/admin/AdminAlertsScreen";
import AdminSecurityScreen from "./pages/admin/AdminSecurityScreen";
import AdminSettingsScreen from "./pages/admin/AdminSettingsScreen";
import LGALayout from "./components/layout/LGALayout";
import LGALoginScreen from "./pages/lga/LGALoginScreen";
import LGADashboardScreen from "./pages/lga/LGADashboardScreen";
import LGAPHCListScreen from "./pages/lga/LGAPHCListScreen";
import LGACreatePHCScreen from "./pages/lga/LGACreatePHCScreen";
import AdminLGAAccountsScreen from "./pages/admin/AdminLGAAccountsScreen";
import AdminCreateLGAAccountScreen from "./pages/admin/AdminCreateLGAAccountScreen";
import AdminCSVUploadScreen from "./pages/admin/AdminCSVUploadScreen";
// Gov Admin Portal
import GovAdminLayout from "./components/layout/GovAdminLayout";
import GovAdminGuard from "./components/GovAdminGuard";
import GovAdminLoginPage from "./pages/gov-admin/GovAdminLoginPage";
import GovAdminDashboard from "./pages/gov-admin/GovAdminDashboard";
import GovFacilitiesScreen from "./pages/gov-admin/GovFacilitiesScreen";
import GovStaffScreen from "./pages/gov-admin/GovStaffScreen";
import GovAdminManagementScreen from "./pages/gov-admin/GovAdminManagementScreen";

import PHCPatientDetailScreen from "./pages/phc/PHCPatientDetailScreen";
import PHCWalkInRegistrationScreen from "./pages/phc/PHCWalkInRegistrationScreen";
import PHCAdviceInterventionScreen from "./pages/phc/PHCAdviceInterventionScreen";
import PHCEscalationScreen from "./pages/phc/PHCEscalationScreen";
import PHCAnalyticsScreen from "./pages/phc/PHCAnalyticsScreen";
import PHCNotificationsScreen from "./pages/phc/PHCNotificationsScreen";
import PHCProfileSettingsScreen from "./pages/phc/PHCProfileSettingsScreen";
import OnboardingScreen from "./pages/OnboardingScreen";
import OnboardingComplete from "./pages/OnboardingComplete";
import DashboardScreen from "./pages/DashboardScreen";
import PatientMessagesScreen from "./pages/PatientMessagesScreen";
import AboutScreen from "./pages/AboutScreen";
import FAQScreen from "./pages/FAQScreen";
import BlogScreen from "./pages/BlogScreen";
import CareersScreen from "./pages/CareersScreen";
import ContactScreen from "./pages/ContactScreen";
// Onboarding step screens
import Step1PersonalInfo from "./pages/onboarding/Step1PersonalInfo";
// Direct patient routes
import DirectRegisterScreen from "./pages/direct/DirectRegisterScreen";
import DirectOnboardingScreen from "./pages/direct/DirectOnboardingScreen";
import DirectOnboardingStep7 from "./pages/direct/DirectOnboardingStep7";
import Step2PhysicalMeasurements from "./pages/onboarding/Step2PhysicalMeasurements";
import Step3SkinChanges from "./pages/onboarding/Step3SkinChanges";
import Step4MenstrualHistory from "./pages/onboarding/Step4MenstrualHistory";
import Step5WearableSetup from "./pages/onboarding/Step5WearableSetup";
import Step6rPPG from "./pages/onboarding/Step6rPPG";
import Step7HealthCentre from "./pages/onboarding/Step7HealthCentre";
import Step7EmergencyHospitals from "./pages/onboarding/Step7EmergencyHospitals";
import Step7Route from "./pages/onboarding/Step7Route";
// Male onboarding steps
import Step2aPhysicalMeasurements from "./pages/onboarding/Step2aPhysicalMeasurements";
import Step3aSkinChanges from "./pages/onboarding/Step3aSkinChanges";
import Step4aMentalHealth from "./pages/onboarding/Step4aMentalHealth";
import Step5aWearableSetup from "./pages/onboarding/Step5aWearableSetup";
import Step6arPPG from "./pages/onboarding/Step6arPPG";
import Step7aHealthCentre from "./pages/onboarding/Step7aHealthCentre";
import MorningCheckIn from "./pages/MorningCheckIn";
import EveningCheckIn from "./pages/EveningCheckIn";
import PeriodLogging from "./pages/PeriodLogging";
import CycleHistory from "./pages/CycleHistory";
import HirsutismScoring from "./pages/HirsutismScoring";
import PHQ4Assessment from "./pages/PHQ4Assessment";
import WeeklyToolsScreen from "./pages/WeeklyToolsScreen";
import DailyToolsScreen from "./pages/DailyToolsScreen";
import DailyContinuousScreen from "./pages/DailyContinuousScreen";
import MentalWellness from "./pages/weekly-tools/MentalWellness";
import MoodCheck from "./pages/weekly-tools/MoodCheck";
import FocusMemory from "./pages/weekly-tools/FocusMemory";
import SleepQuality from "./pages/weekly-tools/SleepQuality";
import CombinedResults from "./pages/weekly-tools/CombinedResults";
import LabResultsUpload from "./pages/LabResultsUpload";
import UltrasoundUpload from "./pages/UltrasoundUpload";
import ClinicalDataStatus from "./pages/ClinicalDataStatus";
import PCOSRiskScore from "./pages/PCOSRiskScore";
import RiskScoreTrend from "./pages/RiskScoreTrend";
import SHAPExplanationDetail from "./pages/SHAPExplanationDetail";
import TriageWithoutLabs from "./pages/TriageWithoutLabs";
import UnauthorizedScreen from "./pages/UnauthorizedScreen";
import NotFound from "./pages/NotFound";
// Profile & Settings
import MyProfileScreen from "./pages/MyProfileScreen";
import NotificationSettingsScreen from "./pages/NotificationSettingsScreen";
import DataPrivacyScreen from "./pages/DataPrivacyScreen";
import ConnectedDevicesScreen from "./pages/ConnectedDevicesScreen";
// Referral & Clinical
import ClinicalReferralScreen from "./pages/ClinicalReferralScreen";
import ClinicalSummaryScreen from "./pages/ClinicalSummaryScreen";
import PatientPanelScreen from "./pages/PatientPanelScreen";
import PatientDetailScreen from "./pages/PatientDetailScreen";
import ClinicianExportScreen from "./pages/ClinicianExportScreen";
// PHC Portal
import PHCLayout from "./components/phc/PHCLayout";
import PHCAdviceScreen from "./pages/phc/PHCAdviceScreen";
// FMC Portal
import FMCPatientDetailScreen from "./pages/fmc/FMCPatientDetailScreen";
import FMCAssignmentScreen from "./pages/fmc/FMCAssignmentScreen";
import FMCDiagnosticsScreen from "./pages/fmc/FMCDiagnosticsScreen";
import FMCConsultationNotesScreen from "./pages/fmc/FMCConsultationNotesScreen";
import FMCTreatmentPlansScreen from "./pages/fmc/FMCTreatmentPlansScreen";
import FMCStaffManagementScreen from "./pages/fmc/FMCStaffManagementScreen";
import FMCClinicianManagementScreen from "./pages/fmc/FMCClinicianManagementScreen";
import FMCNetworkPHCScreen from "./pages/fmc/FMCNetworkPHCScreen";
import RppgCaptureScreen from "./pages/RppgCaptureScreen";
import RppgV8CaptureScreen from "./pages/RppgV8CaptureScreen";
import RppgPassiveSensing from "./pages/RppgPassiveSensing";
import { RppgCaptureReminder } from "./components/RppgCaptureReminder";
import SubscriptionInactiveModal from "./components/SubscriptionInactiveModal";

// subcription
import SubscriptionUpgradeScreen from './pages/SubscriptionUpgradeScreen';
import { SubscriptionGate } from './components/SubscriptionGate';
import AppRouteErrorBoundary from './components/AppRouteErrorBoundary';
import SubscriptionVerifyScreen from './pages/SubscriptionVerifyScreen';
import AdminSubscriptionsScreen from "./pages/admin/AdminSubscriptionsScreen";

const queryClient = new QueryClient();

const AppRoutes = () => {
  const location = useLocation();

  return (
    <AppRouteErrorBoundary key={location.pathname}>
      <Routes>

                    <Route path="/" element={<SplashScreen />} />
                    <Route path="/welcome" element={<WelcomeScreen />} />
                    <Route path="/signup" element={<SignUpScreen />} />
    <Route path="/direct-register" element={<DirectRegisterScreen />} />
    <Route path="/onboarding/direct/:step?" element={<DirectOnboardingScreen />} />
                    <Route path="/login" element={<LoginScreen />} />
                    <Route path="/forgot-password" element={<ForgotPasswordScreen />} />
                    <Route path="/reset-password" element={<ResetPasswordScreen />} />
                    <Route path="/verify-email" element={<VerifyEmailScreen />} />
                    <Route path="/change-password" element={<ChangePasswordScreen />} />
                    <Route path="/about" element={<AboutScreen />} />
                    <Route path="/faq" element={<FAQScreen />} />
                    <Route path="/blog" element={<BlogScreen />} />
                    <Route path="/careers" element={<CareersScreen />} />
                    <Route path="/contact" element={<ContactScreen />} />
                    {/* Clinician Routes */}
                    <Route path="/clinician" element={<ClinicianLayout />}>
                      <Route path="dashboard" element={<ClinicianDashboardScreen />} />
                      <Route path="patient/:id" element={<ClinicianPatientDetailScreen />} />
                      <Route path="treatment-plans" element={<ClinicianTreatmentPlansScreen />} />
                      <Route path="prescriptions" element={<ClinicianPrescriptionsScreen />} />
                      <Route path="prescriptions/patient/:patientId" element={<ClinicianPatientPrescriptionsScreen />} />
                      <Route path="communication" element={<ClinicianCommunicationScreen />} />
                      <Route path="analytics" element={<ClinicianAnalyticsScreen />} />
                      <Route path="profile" element={<ClinicianProfileSettingsScreen />} />
                      <Route path="onboarding" element={<ClinicianOnboardingScreen />} />
                    </Route>
                    <Route path="/clinician/login" element={<ClinicianLoginScreen />} />
                    <Route path="/clinician/register" element={<ClinicianRegistrationScreen />} />
                    <Route path="/clinician/pending-verification" element={<ClinicianPendingVerificationScreen />} />
                    {/* FMC Routes */}
                    <Route path="/fmc/login" element={<FMCStaffLoginScreen />} />
                    <Route path="/fmc/patients" element={<FMCPatientsListScreen />} />
                    <Route path="/fmc/register-patient" element={<RegisterPatientScreen facility="fmc" themeColor="red" facilityName="Federal Medical Centre" />} />
                    <Route path="/fmc/dashboard" element={<FMCMajorRiskDashboardScreen />} />
                    <Route path="/fmc/patient-detail/:caseId" element={<FMCPatientDetailScreen />} />
                    <Route path="/fmc/assignment" element={<FMCAssignmentScreen />} />
                    <Route path="/fmc/diagnostics" element={<FMCDiagnosticsScreen />} />
                    <Route path="/fmc/analytics" element={<FMCAnalyticsScreen />} />
                    <Route path="/fmc/alerts" element={<FMCAlertsScreen />} />
                    <Route path="/fmc/discharge/:caseId" element={<FMCDischargeScreen />} />
                    <Route path="/fmc/profile" element={<FMCProfileSettingsScreen />} />
                    <Route path="/fmc/consultation" element={<FMCConsultationNotesScreen />} />
                    <Route path="/fmc/consultation/:caseId" element={<FMCConsultationNotesScreen />} />
                    <Route path="/fmc/treatment-plans" element={<FMCTreatmentPlansScreen />} />
                    <Route path="/fmc/staff-management" element={<FMCStaffManagementScreen />} />
                    <Route path="/fmc/clinician-management" element={<FMCClinicianManagementScreen />} />
                    <Route path="/fmc/network-phc" element={<FMCNetworkPHCScreen />} />
                    {/* PHC Routes */}
                    <Route path="/phc/login" element={<PHCStaffLoginScreen />} />
                    <Route path="/phc" element={<PHCLayout />}>
                      <Route path="/phc/dashboard" element={<PHCMinorRiskDashboardScreen />} />
                      <Route path="/phc/patients/:id" element={<PHCPatientDetailScreen />} />
                      <Route path="/phc/register" element={<PHCWalkInRegistrationScreen />} />
                      <Route path="/phc/advice" element={<PHCAdviceScreen />} />
                      <Route path="/phc/escalation" element={<PHCEscalationScreen />} />
                      <Route path="/phc/analytics" element={<PHCAnalyticsScreen />} />
                      <Route path="/phc/alerts" element={<PHCNotificationsScreen />} />
                      <Route path="/phc/settings" element={<PHCProfileSettingsScreen />} />
                      <Route path="/phc/staff" element={<PHCStaffManagementScreen />} />
                      <Route path="/phc/clinicians" element={<PHCClinicianManagementScreen />} />
                    </Route>
                    {/* STH Routes */}
                    <Route path="/sth/login" element={<STHStaffLoginScreen />} />
                    <Route path="/sth/patients" element={<PatientsListScreen facility="sth" facilityName="State Hospital" themeColor="teal" />} />
                    <Route path="/sth/register-patient" element={<RegisterPatientScreen facility="sth" themeColor="teal" facilityName="State Hospital" />} />
                    <Route path="/sth" element={<STHLayout />}>
                      <Route path="/sth/dashboard" element={<STHDashboardScreen />} />
                    </Route>
                    {/* STTH Routes */}
                    <Route path="/stth/login" element={<STTHStaffLoginScreen />} />
                    <Route path="/stth/patients" element={<PatientsListScreen facility="stth" facilityName="State Teaching Hospital" themeColor="cyan" />} />
                    <Route path="/stth/register-patient" element={<RegisterPatientScreen facility="stth" themeColor="cyan" facilityName="State Teaching Hospital" />} />
                    <Route path="/stth" element={<STTHLayout />}>
                      <Route path="/stth/dashboard" element={<STTHDashboardScreen />} />
                    </Route>
                    {/* FTH Routes */}
                    <Route path="/fth/login" element={<FTHStaffLoginScreen />} />
                    <Route path="/fth/patients" element={<PatientsListScreen facility="fth" facilityName="Federal Teaching Hospital" themeColor="purple" />} />
                    <Route path="/fth/register-patient" element={<RegisterPatientScreen facility="fth" themeColor="purple" facilityName="Federal Teaching Hospital" />} />
                    <Route path="/fth" element={<FTHLayout />}>
                      <Route path="/fth/dashboard" element={<FTHDashboardScreen />} />
                    </Route>
                    {/* HMO Routes */}
                    <Route path="/hmo/login" element={<HMOStaffLoginScreen />} />
                    <Route path="/hmo/enrollees" element={<PatientsListScreen facility="hmo" facilityName="Health Insurance (HMO)" themeColor="blue" />} />
                    <Route path="/hmo/enroll" element={<RegisterPatientScreen facility="hmo" themeColor="blue" facilityName="Health Insurance (HMO)" />} />
                    <Route path="/hmo" element={<HmoLayout />}>
                      <Route path="/hmo/dashboard" element={<HMODashboardScreen />} />
                    </Route>
{/* Clinic Routes */}
                    <Route path="/clinic/login" element={<ClinicStaffLoginScreen />} />
                    <Route path="/clinic/register-patient" element={<RegisterPatientScreen facility="cln" themeColor="orange" facilityName="Private Clinic" />} />
                    <Route path="/clinic" element={<ClinicLayout />}>
                      <Route path="/clinic/dashboard" element={<ClinicDashboardScreen />} />
                      <Route path="/clinic/staff" element={<ClinicStaffManagementScreen />} />
                      <Route path="/clinic/clinicians" element={<ClinicClinicianManagementScreen />} />
                      <Route path="/clinic/records" element={<ClinicRecordsScreen />} />
                      <Route path="/clinic/patients" element={<PatientsListScreen facility="cln" facilityName="Specialist Clinic" themeColor="orange" />} />
                      <Route path="/clinic/register" element={<ClinicWalkInRegistrationScreen />} />
                      <Route path="/clinic/consultation" element={<ClinicConsultationScreen />} />
                      <Route path="/clinic/prescriptions" element={<ClinicPrescriptionsScreen />} />
                      <Route path="/clinic/analytics" element={<ClinicAnalyticsScreen />} />
                      <Route path="/clinic/profile" element={<ClinicProfileScreen />} />
                    </Route>
                    {/* Private Hospital Routes */}
                    <Route path="/pvt/login" element={<PrivateHospitalLoginScreen />} />
                    <Route path="/pvt/patients" element={<PatientsListScreen facility="pvt" facilityName="Private Hospital" themeColor="amber" />} />
                    <Route path="/pvt/register-patient" element={<RegisterPatientScreen facility="pvt" themeColor="amber" facilityName="Private Hospital" />} />
                    <Route path="/pvt" element={<PVTLayout />}>
                      <Route path="/pvt/dashboard" element={<PVTDashboardScreen />} />
                    </Route>
                    {/* Private Teaching Hospital Routes */}
                    <Route path="/ptth/login" element={<PrivateTeachingHospitalLoginScreen />} />
                    <Route path="/ptth/patients" element={<PatientsListScreen facility="ptth" facilityName="Private Teaching Hospital" themeColor="yellow" />} />
                    <Route path="/ptth/register-patient" element={<RegisterPatientScreen facility="ptth" themeColor="yellow" facilityName="Private Teaching Hospital" />} />
                    <Route path="/ptth" element={<PTTHLayout />}>
                      <Route path="/ptth/dashboard" element={<PTTHDashboardScreen />} />
                    </Route>
                    {/* Private Hospital Routes */}
                    <Route path="/pvt/login" element={<PrivateHospitalLoginScreen />} />
                    <Route path="/pvt" element={<PVTLayout />}>
                      <Route path="/pvt/dashboard" element={<PVTDashboardScreen />} />
                    </Route>
                    {/* Private Teaching Hospital Routes */}
                    <Route path="/ptth/login" element={<PrivateTeachingHospitalLoginScreen />} />
                    <Route path="/ptth" element={<PTTHLayout />}>
                      <Route path="/ptth/dashboard" element={<PTTHDashboardScreen />} />
                    </Route>
                    {/* Admin Routes */}
                    <Route path="/admin/login" element={<AdminLoginScreen />} />
                    <Route path="/system-admin/login" element={<AdminLoginScreen />} />
                    <Route path="/system-admin" element={<AdminLayout />}>
                      <Route index element={<AdminDashboardScreen />} />
                      <Route path="dashboard" element={<AdminDashboardScreen />} />
                      <Route path="users" element={<AdminUsersScreen />} />
                      <Route path="users/add" element={<AdminAddUserScreen />} />
                      <Route path="users/:id" element={<AdminUserDetailScreen />} />
                      <Route path="facilities" element={<AdminFacilitiesScreen />}>
                        <Route index element={<AdminFacilitiesScreen tab="all" />} />
                        <Route path="all" element={<AdminFacilitiesScreen tab="all" />} />
                        <Route path="create" element={<AdminFacilitiesScreen tab="create" />} />
                        <Route path="lga-accounts" element={<AdminFacilitiesScreen tab="lga-accounts" />} />
                        <Route path="lga-accounts/create" element={<AdminFacilitiesScreen tab="create-lga-account" />} />
                        <Route path="csv-upload" element={<AdminFacilitiesScreen tab="csv-upload" />} />
                      </Route>
                      <Route path="facilities/new" element={<Navigate to="/system-admin/facilities?tab=create" replace />} />
                      <Route path="facilities/:id" element={<AdminFacilityDetailScreen />} />
                      <Route path="staff" element={<AdminStaffScreen />} />
                      <Route path="checkins" element={<AdminCheckInsScreen />} />
                      <Route path="onboardings" element={<AdminOnboardingsScreen />} />
                      <Route path="database" element={<AdminDatabaseScreen />} />
                      <Route path="analytics" element={<AdminAnalyticsScreen />} />
                      <Route path="logs" element={<AdminLogsScreen />} />
                      <Route path="health" element={<AdminHealthScreen />} />
                      <Route path="alerts" element={<AdminAlertsScreen />} />
                      <Route path="security" element={<AdminSecurityScreen />} />
                      <Route path="settings" element={<AdminSettingsScreen />} />
                      <Route path="/system-admin/subscriptions" element={<AdminSubscriptionsScreen />} />
                    </Route>
                    {/* LGA Portal Routes */}
                    <Route path="/lga/login" element={<LGALoginScreen />} />
                    <Route path="/lga/dashboard" element={<LGADashboardScreen />} />
                    <Route path="/lga/phcs" element={<LGAPHCListScreen />} />
                    <Route path="/lga/create-phc" element={<LGACreatePHCScreen />} />
                    <Route path="/lga/settings" element={<div className="p-6"><h1 className="text-2xl font-bold">LGA Settings</h1></div>} />
                    {/* Gov Admin Portal Routes */}
                    <Route path="/gov-admin/login" element={<GovAdminLoginPage />} />
                    <Route path="/gov-admin" element={<GovAdminGuard><GovAdminLayout /></GovAdminGuard>}>
                      <Route index element={<GovAdminDashboard />} />
                      <Route path="dashboard" element={<GovAdminDashboard />} />
                      <Route path="facilities" element={<GovFacilitiesScreen />} />
                      <Route path="staff" element={<GovStaffScreen />} />
                      <Route path="admins" element={<GovAdminManagementScreen />} />
                    </Route>

                    {/* Patient Routes */}
                    <Route path="/onboarding" element={<OnboardingScreen />} />
                    <Route element={<Outlet />}>
                       <Route path="/onboarding/step/1" element={<Step1PersonalInfo />} />
                      {/* Female Onboarding Steps */}
                      <Route path="/onboarding/step/2" element={<Step2PhysicalMeasurements />} />
                      {/* Male Onboarding Steps */}
                      <Route path="/onboarding/step/2a" element={<Step2aPhysicalMeasurements />} />
                      <Route path="/onboarding/step/3a" element={<Step3aSkinChanges />} />
                      <Route path="/onboarding/step/4a" element={<Step4aMentalHealth />} />
                      <Route path="/onboarding/step/5a" element={<Step5aWearableSetup />} />
                      <Route path="/onboarding/step/6a" element={<Step6arPPG />} />
                      <Route path="/onboarding/step/7a" element={<Step7aHealthCentre />} />
                      <Route path="/onboarding/step/3" element={<Step3SkinChanges />} />
                      <Route path="/onboarding/step/4" element={<Step4MenstrualHistory />} />
                      <Route path="/onboarding/step/5" element={<Step5WearableSetup />} />
                      <Route path="/onboarding/step/6" element={<Step6rPPG />} />
                      {/* replaced: Step7Route is not defined yet
<Route path="/onboarding/step/7" element={<Step7Route />} /> */}
<Route path="/onboarding/step/7" element={<Step7Route standard={<Step7HealthCentre />} />} /> 
                      <Route path="/onboarding-complete" element={<OnboardingComplete />} />
                    </Route>
                    <Route path="/subscription/upgrade" element={<SubscriptionUpgradeScreen />} />
                    <Route path="/subscription/verify" element={<SubscriptionVerifyScreen />} />
                    <Route path="/messages" element={<PatientMessagesScreen />} />
                    <Route path="/dashboard" element={<SubscriptionGate require="active"><DashboardScreen /></SubscriptionGate>} />
                    <Route path="/checkin/morning" element={<SubscriptionGate require="active"><MorningCheckIn /></SubscriptionGate>} />
                    <Route path="/checkin/evening" element={<SubscriptionGate require="active"><EveningCheckIn /></SubscriptionGate>} />
                    <Route path="/period-logging" element={<SubscriptionGate require="active"><PeriodLogging /></SubscriptionGate>} />
                    <Route path="/cycle-history" element={<SubscriptionGate require="active"><CycleHistory /></SubscriptionGate>} />
                    <Route path="/weekly-tools/hirsutism" element={<SubscriptionGate require="premium"><HirsutismScoring /></SubscriptionGate>} />
                    <Route path="/phq4" element={<SubscriptionGate require="premium"><PHQ4Assessment /></SubscriptionGate>} />
                    <Route path="/weekly-tools" element={<SubscriptionGate require="premium"><WeeklyToolsScreen /></SubscriptionGate>} />
                    <Route path="/daily-tools" element={<SubscriptionGate require="premium"><DailyToolsScreen /></SubscriptionGate>} />
                    <Route path="/daily-continuous" element={<SubscriptionGate require="premium"><DailyContinuousScreen /></SubscriptionGate>} />
                    <Route path="/weekly-tools/mental-wellness" element={<SubscriptionGate require="premium"><MentalWellness /></SubscriptionGate>} />
                    <Route path="/weekly-tools/mood-check" element={<SubscriptionGate require="premium"><MoodCheck /></SubscriptionGate>} />
                    <Route path="/weekly-tools/focus-memory" element={<SubscriptionGate require="premium"><FocusMemory /></SubscriptionGate>} />
                    <Route path="/weekly-tools/sleep-quality" element={<SubscriptionGate require="premium"><SleepQuality /></SubscriptionGate>} />
                    <Route path="/weekly-tools/results" element={<SubscriptionGate require="premium"><CombinedResults /></SubscriptionGate>} />
                    <Route path="/lab-results" element={<SubscriptionGate require="premium"><LabResultsUpload /></SubscriptionGate>} />
                    <Route path="/ultrasound-upload" element={<SubscriptionGate require="premium"><UltrasoundUpload /></SubscriptionGate>} />
                    <Route path="/clinical-status" element={<SubscriptionGate require="premium"><ClinicalDataStatus /></SubscriptionGate>} />
                    <Route path="/risk-score" element={<SubscriptionGate require="premium"><PCOSRiskScore /></SubscriptionGate>} />
                    <Route path="/risk-trend" element={<SubscriptionGate require="premium"><RiskScoreTrend /></SubscriptionGate>} />
                    <Route path="/shap-detail" element={<SubscriptionGate require="premium"><SHAPExplanationDetail /></SubscriptionGate>} />
                    <Route path="/triage-no-labs" element={<SubscriptionGate require="premium"><TriageWithoutLabs /></SubscriptionGate>} />
                    {/* Profile & Settings */}
                    <Route path="/profile" element={<MyProfileScreen />} />
                    <Route path="/settings/notifications" element={<NotificationSettingsScreen />} />
                    <Route path="/settings/privacy" element={<DataPrivacyScreen />} />
                    <Route path="/settings/devices" element={<ConnectedDevicesScreen />} />
                    {/* Referral & Clinical */}
                    <Route path="/referral" element={<SubscriptionGate require="premium"><ClinicalReferralScreen /></SubscriptionGate>} />
                    <Route path="/clinical-summary" element={<SubscriptionGate require="premium"><ClinicalSummaryScreen /></SubscriptionGate>} />
                    {/* Clinician Portal */}
                    <Route path="/clinician/patients" element={<PatientPanelScreen />} />
                    <Route path="/clinician/patient/:id" element={<PatientDetailScreen />} />
                    <Route path="/clinician/patient/:id/export" element={<ClinicianExportScreen />} />
                    {/* Catch-all */}
                    <Route path="/rppg-capture" element={<SubscriptionGate require="active"><RppgCaptureScreen /></SubscriptionGate>} />
                    <Route path="/rppg-v8-capture" element={<SubscriptionGate require="active"><RppgV8CaptureScreen /></SubscriptionGate>} />
                    <Route path="/rppg-passive" element={<SubscriptionGate require="active"><RppgPassiveSensing /></SubscriptionGate>} />
                    <Route path="/unauthorized" element={<UnauthorizedScreen />} />
                    <Route path="*" element={<NotFound />} />
      </Routes>
    </AppRouteErrorBoundary>
  );
};

const App = () => {
  // Handle toast events from axios interceptor
  React.useEffect(() => {
    const handleShowToast = (event: any) => {
      const { message, type } = event.detail;
      // Use the toast system when available
      console.log('Toast event:', { message, type });
    };

    window.addEventListener('show-toast', handleShowToast);

    return () => {
      window.removeEventListener('show-toast', handleShowToast);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <OnboardingProvider>
            <NotificationProvider>
              <TooltipProvider>
                <Toaster />
                <Sonner />
                <ToastContainer />
                <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                  <AppRoutes />
                  <RppgCaptureReminder />
                  <SubscriptionInactiveModal />
                </BrowserRouter>
              </TooltipProvider>
            </NotificationProvider>
          </OnboardingProvider>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
};

export default App;
