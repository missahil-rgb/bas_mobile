import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Platform,
  Alert,
  RefreshControl,
  Image,
  Modal,
  Linking,
  BackHandler,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as FileSystem from 'expo-file-system/legacy';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as WebBrowser from 'expo-web-browser';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import { buildFileUrl, getProductionFileUrl } from '../../utils/fileHelper';
import { uploadMultipart } from '../../utils/uploadHelper';

const COVER_IMAGE = require('../../../assets/images/mobile-cover-image.png');

export interface StaffDocument {
  id: string;
  documentType: string;
  fileUrl: string;
  status: 'VALID' | 'UNDER_REVIEW' | 'REJECTED' | 'EXPIRED' | 'MISSING' | string;
  expiryDate?: string | null;
  notes?: string | null;
  createdAt: string;
}

export interface DocTypeOption {
  label: string;
  value: string;
}

export default function StaffProfileScreen() {
  const router = useRouter();
  const { token, user, apiUrl, refreshUser } = useAuth();
  const userRef = useRef(user);
  userRef.current = user;
  const { theme, isDark } = useTheme();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [triedProdFallback, setTriedProdFallback] = useState(false);

  // Modals
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showPhotoActionModal, setShowPhotoActionModal] = useState(false);
  const [showViewPhotoModal, setShowViewPhotoModal] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Documents state
  const [documents, setDocuments] = useState<StaffDocument[]>([]);
  const [docTypes, setDocTypes] = useState<DocTypeOption[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [downloadingDocId, setDownloadingDocId] = useState<string | null>(null);

  // Document Upload Form state
  const [selectedDocType, setSelectedDocType] = useState('ID_PROOF');
  const [docExpiryDate, setDocExpiryDate] = useState('');
  const [docNotes, setDocNotes] = useState('');
  const [selectedFile, setSelectedFile] = useState<{
    uri: string;
    name: string;
    mimeType: string;
    size?: number;
  } | null>(null);

  // Profile data
  const [profile, setProfile] = useState<any>({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    username: user?.username || '',
    email: user?.email || '',
    phoneNumber: user?.phoneNumber || '',
    role: user?.roles?.[0] || 'Staff',
    employeeId: user?.employeeId || '',
    department: 'Operations',
    designation: 'Associate',
    address: '',
    dateOfBirth: '',
    dateOfJoining: '',
    gender: 'UNDISCLOSED',
    profilePicture: user?.profilePicture || '',
  });

  // Edit form state
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editGender, setEditGender] = useState('UNDISCLOSED');
  const [editDob, setEditDob] = useState('');

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);

  const fetchProfile = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${apiUrl}/profile/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (res.ok) {
        const data = await res.json();
        const userProfile = data.data || data;

        const merged = {
          id: userProfile.id,
          employeeId: userProfile.employeeId || userProfile.employee?.id || 'EMP-2026',
          firstName: userProfile.firstName || '',
          lastName: userProfile.lastName || '',
          username: userProfile.username || userRef.current?.username || 'user',
          email: userProfile.email || userRef.current?.email || '',
          phoneNumber: userProfile.phoneNumber || '',
          role: userProfile.roles?.[0] || 'Staff',
          department:
            typeof userProfile.department === 'object'
              ? userProfile.department?.name || 'General'
              : userProfile.department || 'General',
          designation: userProfile.designation || 'Staff Associate',
          address: userProfile.address || '',
          dateOfBirth: userProfile.dateOfBirth
            ? new Date(userProfile.dateOfBirth).toISOString().split('T')[0]
            : '',
          dateOfJoining: userProfile.dateOfJoining
            ? new Date(userProfile.dateOfJoining).toLocaleDateString()
            : 'Active',
          gender: userProfile.gender || 'UNDISCLOSED',
          profilePicture: userProfile.profilePicture || '',
        };

        setProfile(merged);
        setEditFirstName(merged.firstName);
        setEditLastName(merged.lastName);
        setEditPhone(merged.phoneNumber);
        setEditAddress(merged.address);
        setEditGender(merged.gender);
        setEditDob(merged.dateOfBirth);
      }
    } catch (e) {
      console.warn('Error fetching profile', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, apiUrl]);

  const fetchDocuments = useCallback(async () => {
    if (!token) return;
    try {
      setLoadingDocs(true);
      const res = await fetch(`${apiUrl}/documents/mine`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const resJson = await res.json();
        if (resJson.success && Array.isArray(resJson.data)) {
          setDocuments(resJson.data);
        } else if (Array.isArray(resJson)) {
          setDocuments(resJson);
        }
      }
    } catch (e) {
      console.warn('Error fetching employee documents:', e);
    } finally {
      setLoadingDocs(false);
    }
  }, [token, apiUrl]);

  const fetchDocTypes = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${apiUrl}/documents/types`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const resJson = await res.json();
        if (resJson.success && Array.isArray(resJson.data) && resJson.data.length > 0) {
          setDocTypes(resJson.data);
          setSelectedDocType(resJson.data[0].value);
          return;
        }
      }
    } catch (e) {
      console.warn('Error fetching doc types:', e);
    }

    // Comprehensive Fallbacks
    const fallbackTypes: DocTypeOption[] = [
      { label: 'National ID (Aadhaar / Passport)', value: 'ID_PROOF' },
      { label: 'Address Proof', value: 'ADDRESS_PROOF' },
      { label: 'Resume / CV', value: 'RESUME' },
      { label: 'Offer Letter', value: 'OFFER_LETTER' },
      { label: 'Experience Letter', value: 'EXPERIENCE_LETTER' },
      { label: 'Education Certificates', value: 'EDUCATION_CERTIFICATE' },
      { label: 'PAN Card', value: 'PAN_CARD' },
      { label: 'Bank Passbook / Cheque', value: 'BANK_DOCUMENT' },
      { label: 'Other Document', value: 'OTHER' },
    ];
    setDocTypes(fallbackTypes);
    setSelectedDocType(fallbackTypes[0].value);
  }, [token, apiUrl]);

  useEffect(() => {
    fetchProfile();
    fetchDocuments();
    fetchDocTypes();
  }, [fetchProfile, fetchDocuments, fetchDocTypes]);

  const onRefresh = () => {
    setRefreshing(true);
    setAvatarError(false);
    setTriedProdFallback(false);
    fetchProfile();
    fetchDocuments();
  };

  const formatDocTypeName = (type: string) => {
    if (!type) return 'Document';
    const found = docTypes.find((d) => d.value === type);
    if (found) return found.label;
    return type
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  };

  const getDocStatusConfig = (status: string) => {
    switch (status?.toUpperCase()) {
      case 'VALID':
      case 'VERIFIED':
        return {
          label: 'Verified',
          color: '#16a34a',
          bg: isDark ? 'rgba(22,163,74,0.18)' : '#dcfce7',
          icon: 'check-circle' as const,
        };
      case 'UNDER_REVIEW':
      case 'PENDING':
        return {
          label: 'Under Review',
          color: '#f59e0b',
          bg: isDark ? 'rgba(245,158,11,0.18)' : '#fef3c7',
          icon: 'clock' as const,
        };
      case 'REJECTED':
        return {
          label: 'Rejected',
          color: '#ef4444',
          bg: isDark ? 'rgba(239,68,68,0.18)' : '#fee2e2',
          icon: 'x-circle' as const,
        };
      case 'EXPIRED':
        return {
          label: 'Expired',
          color: '#f43f5e',
          bg: isDark ? 'rgba(244,63,94,0.18)' : '#ffe4e6',
          icon: 'alert-triangle' as const,
        };
      default:
        return {
          label: status || 'Uploaded',
          color: '#94a3b8',
          bg: isDark ? 'rgba(148,163,184,0.18)' : '#f1f5f9',
          icon: 'file' as const,
        };
    }
  };

  const getDocFileIcon = (fileUrl?: string) => {
    const ext = (fileUrl || '').split('.').pop()?.toLowerCase();
    if (ext === 'pdf') {
      return { icon: 'file-text' as const, color: '#ef4444', bg: isDark ? 'rgba(239,68,68,0.15)' : '#fee2e2' };
    }
    if (ext === 'jpg' || ext === 'jpeg' || ext === 'png' || ext === 'webp') {
      return { icon: 'image' as const, color: '#8b5cf6', bg: isDark ? 'rgba(139,92,246,0.15)' : '#ede9fe' };
    }
    if (ext === 'doc' || ext === 'docx') {
      return { icon: 'file-text' as const, color: '#3b82f6', bg: isDark ? 'rgba(59,130,246,0.15)' : '#dbeafe' };
    }
    if (ext === 'xls' || ext === 'xlsx' || ext === 'csv') {
      return { icon: 'grid' as const, color: '#10b981', bg: isDark ? 'rgba(16,185,129,0.15)' : '#d1fae5' };
    }
    return { icon: 'file' as const, color: Brand.orange, bg: isDark ? 'rgba(249,115,22,0.15)' : '#ffedd5' };
  };

  const getCleanMimeType = (filename: string, rawMime?: string | null) => {
    if (rawMime && rawMime !== '*/*' && rawMime !== 'application/octet-stream') {
      return rawMime;
    }
    const ext = filename.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'pdf': return 'application/pdf';
      case 'png': return 'image/png';
      case 'jpg':
      case 'jpeg': return 'image/jpeg';
      case 'webp': return 'image/webp';
      case 'doc': return 'application/msword';
      case 'docx': return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      case 'xls': return 'application/vnd.ms-excel';
      case 'xlsx': return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      case 'txt': return 'text/plain';
      case 'csv': return 'text/csv';
      default: return rawMime || 'application/octet-stream';
    }
  };

  const handlePickFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['*/*'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const filename = asset.name || 'document.pdf';
        const mimeType = getCleanMimeType(filename, asset.mimeType);
        setSelectedFile({
          uri: asset.uri,
          name: filename,
          mimeType,
          size: asset.size,
        });
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to select document');
    }
  };

  const handleUploadDocument = async () => {
    if (!selectedFile) {
      Alert.alert('Validation Error', 'Please select a document file.');
      return;
    }
    if (!selectedDocType) {
      Alert.alert('Validation Error', 'Please choose a document type.');
      return;
    }

    setUploadingDoc(true);
    try {
      const empId =
        (user as any)?.employeeId ||
        (profile.employeeId && profile.employeeId !== 'EMP-2026' ? profile.employeeId : '');

      await uploadMultipart({
        url: `${apiUrl}/documents`,
        token,
        fileFieldName: 'file',
        file: selectedFile,
        fields: {
          documentType: selectedDocType,
          expiryDate: docExpiryDate.trim() || undefined,
          notes: docNotes.trim() || undefined,
          employeeId: empId || undefined,
        },
      });

      Alert.alert('Success', 'Document uploaded successfully!');
      setShowUploadModal(false);
      setSelectedFile(null);
      setDocExpiryDate('');
      setDocNotes('');
      fetchDocuments();
    } catch (err: any) {
      Alert.alert('Upload Failed', err.message || 'Could not upload document.');
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDownloadDocument = async (doc: StaffDocument) => {
    const fileUrl = buildFileUrl(doc.fileUrl, apiUrl);
    if (!fileUrl) {
      Alert.alert('Download Error', 'Document URL is not available.');
      return;
    }

    const rawFileName = doc.fileUrl.split('/').pop() || '';
    const cleanName = rawFileName || `${doc.documentType.toLowerCase()}_${doc.id}.pdf`;

    setDownloadingDocId(doc.id);

    try {
      if (Platform.OS === 'web') {
        const link = document.createElement('a');
        link.href = fileUrl;
        link.download = cleanName;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        Alert.alert('Download Started', `Downloading "${cleanName}" to your Downloads folder.`);
        return;
      }

      if (Platform.OS === 'android') {
        // 1. Download to temporary cache
        const tempUri = `${FileSystem.cacheDirectory}${cleanName}`;
        const downloadRes = await FileSystem.downloadAsync(fileUrl, tempUri, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (downloadRes.status !== 200) {
          throw new Error(`Failed to download file (Server HTTP ${downloadRes.status})`);
        }

        // 2. Request directory permissions via StorageAccessFramework (opens folder chooser where user can select Downloads)
        const permissions = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
        if (!permissions.granted) {
          Alert.alert('Permission Required', 'Permission is required to save the file to Downloads.');
          return;
        }

        // 3. Read cached file as Base64
        const base64Data = await FileSystem.readAsStringAsync(downloadRes.uri, {
          encoding: FileSystem.EncodingType.Base64,
        });

        // 4. Determine MIME type
        const ext = cleanName.split('.').pop()?.toLowerCase();
        let mimeType = 'application/octet-stream';
        if (ext === 'pdf') mimeType = 'application/pdf';
        else if (ext === 'png') mimeType = 'image/png';
        else if (ext === 'jpg' || ext === 'jpeg') mimeType = 'image/jpeg';
        else if (ext === 'docx') mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        else if (ext === 'xlsx') mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

        // 5. Create file in user's selected Downloads folder
        const createdFileUri = await FileSystem.StorageAccessFramework.createFileAsync(
          permissions.directoryUri,
          cleanName,
          mimeType
        );

        // 6. Write base64 content
        await FileSystem.StorageAccessFramework.writeAsStringAsync(createdFileUri, base64Data, {
          encoding: FileSystem.EncodingType.Base64,
        });

        Alert.alert(
          'Download Complete',
          `"${cleanName}" has been successfully downloaded to your selected internal storage folder in Downloads!`
        );
      } else {
        // iOS
        const docUri = `${FileSystem.documentDirectory}${cleanName}`;
        const downloadRes = await FileSystem.downloadAsync(fileUrl, docUri, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (downloadRes.status === 200) {
          Alert.alert('Download Complete', `File saved to Documents: ${cleanName}`);
        }
      }
    } catch (err: any) {
      console.error('Download error:', err);
      Alert.alert('Download Failed', err.message || 'Unable to download file.');
    } finally {
      setDownloadingDocId(null);
    }
  };

  const handleViewDocument = async (doc: StaffDocument) => {
    const fileUrl = buildFileUrl(doc.fileUrl, apiUrl);
    if (!fileUrl) {
      Alert.alert('Error', 'Document URL is not available.');
      return;
    }
    try {
      await WebBrowser.openBrowserAsync(fileUrl);
    } catch {
      Linking.openURL(fileUrl);
    }
  };

  const handleSaveProfile = async () => {
    if (!token) return;
    setSaving(true);
    try {
      const payload: any = {
        firstName: editFirstName.trim(),
        lastName: editLastName.trim(),
        phoneNumber: editPhone.trim(),
        address: editAddress.trim(),
        gender: editGender,
      };

      if (editDob) {
        payload.dateOfBirth = new Date(editDob).toISOString();
      }

      const res = await fetch(`${apiUrl}/profile/me`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const resJson = await res.json();
      if (!res.ok) {
        throw new Error(resJson.error || resJson.message || 'Update failed');
      }

      setShowEditModal(false);
      fetchProfile();
      if (refreshUser) {
        refreshUser();
      }
      if (Platform.OS === 'web') {
        window.alert('Profile updated successfully!');
      } else {
        Alert.alert('Success', 'Profile updated successfully!');
      }
    } catch (e: any) {
      if (Platform.OS === 'web') {
        window.alert(e.message || 'Failed to update profile');
      } else {
        Alert.alert('Error', e.message || 'Failed to update profile');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!token) return;
    if (!currentPassword) {
      Alert.alert('Validation Error', 'Please enter your current password.');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      Alert.alert('Validation Error', 'New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Validation Error', 'Passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`${apiUrl}/profile/change-password`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const resJson = await res.json();
      if (!res.ok) {
        throw new Error(resJson.error || resJson.message || 'Password update failed');
      }

      setShowPasswordModal(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      if (Platform.OS === 'web') {
        window.alert('Password changed successfully!');
      } else {
        Alert.alert('Success', 'Password changed successfully!');
      }
    } catch (e: any) {
      if (Platform.OS === 'web') {
        window.alert(e.message || 'Failed to change password');
      } else {
        Alert.alert('Error', e.message || 'Failed to change password');
      }
    } finally {
      setSaving(false);
    }
  };

  const fullName = profile.firstName
    ? `${profile.firstName} ${profile.lastName || ''}`.trim()
    : profile.username || 'Staff Member';

  const initials =
    ((profile.firstName?.[0] || '') + (profile.lastName?.[0] || '')).toUpperCase() ||
    (profile.username?.[0] || 'U').toUpperCase();

  const currentPic = profile.profilePicture || user?.profilePicture;

  const avatarUri = useMemo(() => {
    if (!currentPic || avatarError) return null;
    if (triedProdFallback) {
      return getProductionFileUrl(currentPic);
    }
    return buildFileUrl(currentPic, apiUrl);
  }, [currentPic, apiUrl, avatarError, triedProdFallback]);

  const handleAvatarError = () => {
    if (!triedProdFallback) {
      // If local server doesn't have the image file, smoothly fallback to production storage
      setTriedProdFallback(true);
    } else {
      setAvatarError(true);
    }
  };

  const handleViewPhoto = () => {
    setShowPhotoActionModal(false);
    setShowViewPhotoModal(true);
  };

  const uploadProfilePhoto = async (asset: ImagePicker.ImagePickerAsset) => {
    if (!token || !apiUrl) return;
    setUploadingAvatar(true);
    try {
      const ext = asset.mimeType?.split('/')[1] || 'jpg';
      const fileName = asset.fileName || `avatar_${Date.now()}.${ext}`;

      const res = await uploadMultipart({
        url: `${apiUrl}/profile/me`,
        method: 'PATCH',
        token,
        fileFieldName: 'profilePicture',
        file: {
          uri: asset.uri,
          name: fileName,
          type: asset.mimeType || 'image/jpeg',
        },
      });

      setAvatarError(false);
      setTriedProdFallback(false);

      const updatedPath =
        res?.employee?.profilePicture ||
        res?.data?.profilePicture ||
        res?.profilePicture;

      if (updatedPath) {
        setProfile((prev: any) => ({ ...prev, profilePicture: updatedPath }));
      }

      if (refreshUser) {
        await refreshUser();
      } else {
        await fetchProfile();
      }

      if (Platform.OS === 'web') {
        window.alert('Profile picture updated successfully!');
      } else {
        Alert.alert('Success', 'Profile picture updated successfully!');
      }
    } catch (err: any) {
      console.error('Failed to upload profile picture:', err);
      if (Platform.OS === 'web') {
        window.alert(err.message || 'Could not update profile picture.');
      } else {
        Alert.alert('Upload Failed', err.message || 'Could not update profile picture.');
      }
    } finally {
      setUploadingAvatar(false);
    }
  };

  const ensureGalleryPermission = async (): Promise<boolean> => {
    if (Platform.OS === 'web') return true;

    try {
      // 1. Check current status
      const current = await ImagePicker.getMediaLibraryPermissionsAsync();
      if (current.granted) {
        return true;
      }

      // 2. Request permission explicitly from the user via native OS dialog
      const requested = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (requested.granted) {
        return true;
      }

      // 3. Permission was NOT granted -> block upload and guide user
      if (!requested.canAskAgain) {
        Alert.alert(
          'Photo Permission Required',
          'Permission to access your photos is required to select and upload a profile picture. Please enable photo access in your device settings.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Open Settings',
              onPress: () => {
                Linking.openSettings().catch(() => { });
              },
            },
          ]
        );
      } else {
        Alert.alert(
          'Permission Denied',
          'Photo library permission was not granted. You cannot upload a photo without granting permission.'
        );
      }
      return false;
    } catch (err: any) {
      console.warn('Gallery permission error:', err);
      Alert.alert('Permission Error', err.message || 'Unable to request photo permission.');
      return false;
    }
  };

  const ensureCameraPermission = async (): Promise<boolean> => {
    if (Platform.OS === 'web') return true;

    try {
      // 1. Check current camera permission
      const current = await ImagePicker.getCameraPermissionsAsync();
      if (current.granted) {
        return true;
      }

      // 2. Request camera permission explicitly from the user via native OS dialog
      const requested = await ImagePicker.requestCameraPermissionsAsync();
      if (requested.granted) {
        return true;
      }

      // 3. Permission was NOT granted -> block upload and guide user
      if (!requested.canAskAgain) {
        Alert.alert(
          'Camera Permission Required',
          'Camera access is required to take and upload a profile picture. Please enable camera permission in your device settings.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Open Settings',
              onPress: () => {
                Linking.openSettings().catch(() => { });
              },
            },
          ]
        );
      } else {
        Alert.alert(
          'Permission Denied',
          'Camera permission was not granted. You cannot take or upload a photo without granting camera permission.'
        );
      }
      return false;
    } catch (err: any) {
      console.warn('Camera permission error:', err);
      Alert.alert('Permission Error', err.message || 'Unable to request camera permission.');
      return false;
    }
  };

  const handlePickFromGallery = async () => {
    setShowPhotoActionModal(false);

    // Ask for permission first and ONLY proceed if permission was granted
    const hasPermission = await ensureGalleryPermission();
    if (!hasPermission) {
      return;
    }

    try {
      let result: ImagePicker.ImagePickerResult;
      try {
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.85,
        });
      } catch (cropErr) {
        console.warn('Cropped image pick failed, falling back to uncropped:', cropErr);
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: false,
          quality: 0.85,
        });
      }

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        await uploadProfilePhoto(asset);
      }
    } catch (err: any) {
      console.warn('Pick photo error:', err);
      const msg = err?.message || 'Failed to select photo';
      if (Platform.OS === 'web') {
        window.alert(msg);
      } else {
        Alert.alert('Error', msg);
      }
    }
  };

  const handleTakePhoto = async () => {
    setShowPhotoActionModal(false);

    // Ask for permission first and ONLY proceed if permission was granted
    const hasPermission = await ensureCameraPermission();
    if (!hasPermission) {
      return;
    }

    try {
      let result: ImagePicker.ImagePickerResult;
      try {
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.85,
        });
      } catch (cropErr) {
        console.warn('Cropped camera capture failed, falling back to uncropped:', cropErr);
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          allowsEditing: false,
          quality: 0.85,
        });
      }

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        await uploadProfilePhoto(asset);
      }
    } catch (err: any) {
      console.warn('Camera error:', err);
      const msg = err?.message || 'Failed to capture photo';
      if (Platform.OS === 'web') {
        window.alert(msg);
      } else {
        Alert.alert('Error', msg);
      }
    }
  };

  const handleRemovePhoto = () => {
    setShowPhotoActionModal(false);
    if (!currentPic) {
      if (Platform.OS === 'web') {
        window.alert('You currently do not have a custom profile picture set.');
      } else {
        Alert.alert('No Photo', 'You currently do not have a custom profile picture set.');
      }
      return;
    }

    const confirmRemove = async () => {
      if (!token || !apiUrl) return;
      setUploadingAvatar(true);
      try {
        const res = await fetch(`${apiUrl}/profile/me`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ profilePicture: null }),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || errData.message || 'Failed to remove picture');
        }

        setProfile((prev: any) => ({ ...prev, profilePicture: '' }));
        setAvatarError(false);
        setTriedProdFallback(false);

        if (refreshUser) {
          await refreshUser();
        } else {
          await fetchProfile();
        }

        if (Platform.OS === 'web') {
          window.alert('Profile picture removed successfully.');
        } else {
          Alert.alert('Success', 'Profile picture removed successfully.');
        }
      } catch (err: any) {
        console.error('Failed to remove profile picture:', err);
        if (Platform.OS === 'web') {
          window.alert(err.message || 'Could not remove profile picture.');
        } else {
          Alert.alert('Error', err.message || 'Could not remove profile picture.');
        }
      } finally {
        setUploadingAvatar(false);
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to remove your profile picture?')) {
        confirmRemove();
      }
    } else {
      Alert.alert(
        'Remove Photo',
        'Are you sure you want to remove your profile picture? Your avatar will revert to your name initials.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Remove',
            style: 'destructive',
            onPress: confirmRemove,
          },
        ]
      );
    }
  };

  // Refined Color System: Professional & Non-Irritating Orange Harmony
  const bg = isDark ? '#000000' : '#ffffff';
  const sheetBg = isDark ? '#121212' : '#ffffff';
  const inputBg = isDark ? '#1a1a1a' : '#f8fafc';
  const dividerColor = isDark ? '#1f1f1f' : '#f1f5f9';
  const textColor = isDark ? '#ffffff' : '#0f172a';
  const textMutedColor = isDark ? '#94a3b8' : '#64748b';

  // Professional Orange Accent Tokens (Balanced in both light and dark modes)
  const orangeAccent = Brand.orange; // #F97316
  const orangeIconColor = isDark ? '#fb923c' : '#ea580c';
  const avatarBorderColor = isDark ? 'rgba(249, 115, 22, 0.45)' : '#fed7aa';
  const avatarFallbackBg = isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed';
  const pillBg = isDark ? 'rgba(249, 115, 22, 0.10)' : '#fff7ed';
  const pillBorder = isDark ? 'rgba(249, 115, 22, 0.22)' : '#ffedd5';
  const pillText = isDark ? '#fb923c' : '#c2410c';

  // Android hardware back handler: returns to Settings
  useEffect(() => {
    const onBackPress = () => {
      router.replace('/staff/settings' as any);
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [router]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: bg }]} edges={['top']}>
      {/* Top Header */}
      <View style={[styles.header, { backgroundColor: bg }]}>
        <TouchableOpacity
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/staff/settings' as any);
            }
          }}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <Feather name="chevron-left" size={20} color={textColor} />
          <Text style={[styles.backBtnText, { color: textMutedColor }]}>Back</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textColor }]}>Profile</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={orangeAccent} />
        </View>
      ) : (
        <ScrollView
          style={[styles.scrollView, { backgroundColor: bg }]}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={orangeAccent}
              colors={[orangeAccent]}
            />
          }
        >
          {/* Cover Photo Banner (Reference: mobile-cover-image.png) */}
          <View style={[styles.coverBannerWrap, { backgroundColor: isDark ? '#0f172a' : '#f8fafc' }]}>
            <Image
              source={COVER_IMAGE}
              style={styles.coverBannerImg}
              resizeMode="cover"
            />
            {/* Subtle Gradient / Theme Overlay for Contrast */}
            <View
              style={[
                styles.coverBannerOverlay,
                {
                  backgroundColor: isDark
                    ? 'rgba(0, 0, 0, 0.40)'
                    : 'rgba(15, 23, 42, 0.05)',
                },
              ]}
            />
            {/* Enterprise Tag Badge */}
            <View style={styles.coverBrandBadge}>
              <View style={styles.coverBrandDot} />
              <Text style={styles.coverBrandText}>Enterprise Profile</Text>
            </View>
          </View>

          {/* Hero Profile Section */}
          <View style={styles.heroSection}>
            {/* Avatar with Subtle Warm Accent Ring & Camera Badge */}
            <View style={styles.avatarWrap}>
              <TouchableOpacity
                activeOpacity={0.88}
                onPress={() => setShowPhotoActionModal(true)}
                style={styles.avatarTouch}
              >
                {avatarUri ? (
                  <Image
                    key={avatarUri}
                    source={{ uri: avatarUri }}
                    style={[styles.avatarImg, { borderColor: isDark ? '#141414' : '#ffffff' }]}
                    onError={handleAvatarError}
                  />
                ) : (
                  <View
                    style={[
                      styles.avatarFallback,
                      { backgroundColor: avatarFallbackBg, borderColor: isDark ? '#141414' : '#ffffff' },
                    ]}
                  >
                    <Text style={[styles.avatarInitials, { color: orangeIconColor }]}>
                      {initials}
                    </Text>
                  </View>
                )}

                {/* Loading indicator overlay during upload/delete */}
                {uploadingAvatar && (
                  <View style={styles.avatarLoadingOverlay}>
                    <ActivityIndicator size="small" color="#ffffff" />
                  </View>
                )}
              </TouchableOpacity>

              {/* Camera Icon Badge in the photo */}
              <TouchableOpacity
                style={[
                  styles.cameraBadgeBtn,
                  { borderColor: isDark ? '#141414' : '#ffffff', backgroundColor: orangeAccent },
                ]}
                activeOpacity={0.85}
                onPress={() => setShowPhotoActionModal(true)}
                disabled={uploadingAvatar}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather name="camera" size={13} color="#ffffff" />
              </TouchableOpacity>
            </View>

            {/* Name with Verified Check */}
            <View style={styles.heroNameRow}>
              <Text style={[styles.heroName, { color: textColor }]}>{fullName}</Text>
              <Feather name="check-circle" size={17} color={orangeAccent} style={{ marginLeft: 6 }} />
            </View>

            <Text style={[styles.heroUsername, { color: textMutedColor }]}>@{profile.username}</Text>

            {/* Department & Role Tag Pills with Soft Warm Tint */}
            <View style={styles.tagRow}>
              <View style={[styles.tagPill, { backgroundColor: pillBg, borderColor: pillBorder }]}>
                <Text style={[styles.tagText, { color: pillText }]}>
                  ID: #{profile.employeeId}
                </Text>
              </View>
              <View style={[styles.tagPill, { backgroundColor: pillBg, borderColor: pillBorder }]}>
                <Text style={[styles.tagText, { color: pillText }]}>
                  {profile.department} • {profile.designation}
                </Text>
              </View>
            </View>

            {/* Action Buttons Row */}
            <View style={styles.actionsRow}>
              {/* Primary: Solid Brand Orange */}
              <TouchableOpacity
                activeOpacity={0.88}
                onPress={() => setShowEditModal(true)}
                style={styles.primaryActionBtn}
              >
                <Feather name="edit-2" size={14} color="#ffffff" style={{ marginRight: 6 }} />
                <Text style={styles.primaryActionBtnText}>Edit Profile</Text>
              </TouchableOpacity>

              {/* Secondary: Subtle Warm Outline */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setShowPasswordModal(true)}
                style={[
                  styles.secondaryActionBtn,
                  {
                    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : '#ffffff',
                    borderColor: isDark ? 'rgba(249, 115, 22, 0.3)' : '#fed7aa',
                  },
                ]}
              >
                <Feather name="lock" size={14} color={orangeIconColor} style={{ marginRight: 6 }} />
                <Text style={[styles.secondaryActionBtnText, { color: textColor }]}>Password</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Separation Line */}
          <View style={[styles.dividerLine, { backgroundColor: dividerColor }]} />

          {/* SECTION 1: Personal Details */}
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeadingRow}>
              <View style={styles.headingAccentBar} />
              <Text style={[styles.sectionHeading, { color: textMutedColor }]}>Personal details</Text>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Feather name="mail" size={15} color={orangeIconColor} style={styles.infoIcon} />
                <Text style={[styles.infoLabel, { color: textMutedColor }]}>Email</Text>
              </View>
              <Text style={[styles.infoValue, { color: textColor }]}>{profile.email || '—'}</Text>
            </View>
            <View style={[styles.rowDivider, { backgroundColor: dividerColor }]} />

            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Feather name="phone" size={15} color={orangeIconColor} style={styles.infoIcon} />
                <Text style={[styles.infoLabel, { color: textMutedColor }]}>Phone</Text>
              </View>
              <Text style={[styles.infoValue, { color: textColor }]}>{profile.phoneNumber || '—'}</Text>
            </View>
            <View style={[styles.rowDivider, { backgroundColor: dividerColor }]} />

            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Feather name="user" size={15} color={orangeIconColor} style={styles.infoIcon} />
                <Text style={[styles.infoLabel, { color: textMutedColor }]}>Gender</Text>
              </View>
              <Text style={[styles.infoValue, { color: textColor }]}>{profile.gender || '—'}</Text>
            </View>
            <View style={[styles.rowDivider, { backgroundColor: dividerColor }]} />

            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Feather name="calendar" size={15} color={orangeIconColor} style={styles.infoIcon} />
                <Text style={[styles.infoLabel, { color: textMutedColor }]}>Date of birth</Text>
              </View>
              <Text style={[styles.infoValue, { color: textColor }]}>{profile.dateOfBirth || '—'}</Text>
            </View>
            <View style={[styles.rowDivider, { backgroundColor: dividerColor }]} />

            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Feather name="map-pin" size={15} color={orangeIconColor} style={styles.infoIcon} />
                <Text style={[styles.infoLabel, { color: textMutedColor }]}>Address</Text>
              </View>
              <Text style={[styles.infoValue, { color: textColor }]}>{profile.address || '—'}</Text>
            </View>
          </View>

          {/* Separation Line */}
          <View style={[styles.dividerLine, { backgroundColor: dividerColor }]} />

          {/* SECTION 2: Work & Role */}
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeadingRow}>
              <View style={styles.headingAccentBar} />
              <Text style={[styles.sectionHeading, { color: textMutedColor }]}>Work & Employment</Text>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Feather name="hash" size={15} color={orangeIconColor} style={styles.infoIcon} />
                <Text style={[styles.infoLabel, { color: textMutedColor }]}>Employee ID</Text>
              </View>
              <Text style={[styles.infoValue, { color: textColor }]}>#{profile.employeeId}</Text>
            </View>
            <View style={[styles.rowDivider, { backgroundColor: dividerColor }]} />

            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Feather name="layers" size={15} color={orangeIconColor} style={styles.infoIcon} />
                <Text style={[styles.infoLabel, { color: textMutedColor }]}>Department</Text>
              </View>
              <Text style={[styles.infoValue, { color: textColor }]}>{profile.department}</Text>
            </View>
            <View style={[styles.rowDivider, { backgroundColor: dividerColor }]} />

            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Feather name="briefcase" size={15} color={orangeIconColor} style={styles.infoIcon} />
                <Text style={[styles.infoLabel, { color: textMutedColor }]}>Designation</Text>
              </View>
              <Text style={[styles.infoValue, { color: textColor }]}>{profile.designation}</Text>
            </View>
            <View style={[styles.rowDivider, { backgroundColor: dividerColor }]} />

            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Feather name="shield" size={15} color={orangeIconColor} style={styles.infoIcon} />
                <Text style={[styles.infoLabel, { color: textMutedColor }]}>Role access</Text>
              </View>
              <Text style={[styles.infoValue, { color: textColor }]}>{profile.role} (Staff)</Text>
            </View>
            <View style={[styles.rowDivider, { backgroundColor: dividerColor }]} />

            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Feather name="clock" size={15} color={orangeIconColor} style={styles.infoIcon} />
                <Text style={[styles.infoLabel, { color: textMutedColor }]}>Date joined</Text>
              </View>
              <Text style={[styles.infoValue, { color: textColor }]}>{profile.dateOfJoining}</Text>
            </View>
          </View>

          {/* Separation Line */}
          <View style={[styles.dividerLine, { backgroundColor: dividerColor }]} />

          {/* SECTION 3: Verified & Uploaded Documents */}
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeadingRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                <View style={styles.headingAccentBar} />
                <Text style={[styles.sectionHeading, { color: textMutedColor }]}>EMPLOYMENT & VERIFIED DOCUMENTS</Text>
                {documents.length > 0 && (
                  <View style={[styles.docCountBadge, { backgroundColor: isDark ? 'rgba(249,115,22,0.18)' : '#fff7ed' }]}>
                    <Text style={[styles.docCountText, { color: Brand.orange }]}>{documents.length}</Text>
                  </View>
                )}
              </View>

              <TouchableOpacity
                style={[styles.uploadHeaderBtn, { backgroundColor: Brand.orange }]}
                onPress={() => setShowUploadModal(true)}
                activeOpacity={0.8}
              >
                <Feather name="upload-cloud" size={13} color="#ffffff" />
                <Text style={styles.uploadHeaderBtnText}>Upload</Text>
              </TouchableOpacity>
            </View>

            {loadingDocs ? (
              <View style={styles.docLoadingBox}>
                <ActivityIndicator size="small" color={orangeAccent} />
                <Text style={[styles.docLoadingText, { color: textMutedColor }]}>Loading documents...</Text>
              </View>
            ) : documents.length === 0 ? (
              <View style={[styles.emptyDocsBox, { backgroundColor: inputBg, borderColor: dividerColor }]}>
                <View style={[styles.emptyDocsIconCircle, { backgroundColor: isDark ? 'rgba(249,115,22,0.12)' : '#fff7ed' }]}>
                  <Feather name="file-text" size={24} color={Brand.orange} />
                </View>
                <Text style={[styles.emptyDocsTitle, { color: textColor }]}>No Documents Uploaded</Text>
                <Text style={[styles.emptyDocsSub, { color: textMutedColor }]}>
                  Upload your national ID, education proofs, and employment contracts for official verification.
                </Text>
                <TouchableOpacity
                  style={[styles.emptyUploadBtn, { backgroundColor: Brand.orange }]}
                  onPress={() => setShowUploadModal(true)}
                  activeOpacity={0.85}
                >
                  <Feather name="upload-cloud" size={14} color="#ffffff" />
                  <Text style={styles.emptyUploadBtnText}>Upload First Document</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.docsListContainer}>
                {documents.map((doc, idx) => {
                  const statusConfig = getDocStatusConfig(doc.status);
                  const fileIcon = getDocFileIcon(doc.fileUrl);
                  const isDownloading = downloadingDocId === doc.id;

                  return (
                    <View key={doc.id || idx}>
                      {idx > 0 && <View style={[styles.rowDivider, { backgroundColor: dividerColor }]} />}
                      <View style={styles.docRow}>
                        <View style={styles.docLeft}>
                          <View style={[styles.docIconBox, { backgroundColor: fileIcon.bg }]}>
                            <Feather name={fileIcon.icon} size={18} color={fileIcon.color} />
                          </View>
                          <View style={{ flex: 1, minWidth: 0 }}>
                            <View style={styles.docTitleRow}>
                              <Text style={[styles.docTitle, { color: textColor }]} numberOfLines={1}>
                                {formatDocTypeName(doc.documentType)}
                              </Text>
                              <View style={[styles.docStatusBadge, { backgroundColor: statusConfig.bg }]}>
                                <Feather name={statusConfig.icon} size={10} color={statusConfig.color} />
                                <Text style={[styles.docStatusText, { color: statusConfig.color }]}>
                                  {statusConfig.label}
                                </Text>
                              </View>
                            </View>

                            <View style={styles.docMetaRow}>
                              <Text style={[styles.docMetaText, { color: textMutedColor }]}>
                                Uploaded: {new Date(doc.createdAt).toLocaleDateString()}
                              </Text>
                              {doc.expiryDate && (
                                <Text style={[styles.docMetaText, { color: textMutedColor }]}>
                                  • Exp: {new Date(doc.expiryDate).toLocaleDateString()}
                                </Text>
                              )}
                            </View>

                            {doc.notes ? (
                              <View style={[styles.docNoteBubble, { backgroundColor: isDark ? '#1a1a1a' : '#f8fafc', borderColor: dividerColor }]}>
                                <Feather name="info" size={10} color={textMutedColor} style={{ marginTop: 2 }} />
                                <Text style={[styles.docNoteText, { color: textMutedColor }]} numberOfLines={2}>
                                  {doc.notes}
                                </Text>
                              </View>
                            ) : null}
                          </View>
                        </View>

                        {/* Action buttons */}
                        <View style={styles.docActionsCol}>
                          <TouchableOpacity
                            style={[styles.docActionBtn, { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' }]}
                            onPress={() => handleViewDocument(doc)}
                            activeOpacity={0.7}
                            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                          >
                            <Feather name="eye" size={14} color={textColor} />
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={[
                              styles.docActionBtn,
                              styles.downloadActionBtn,
                              { backgroundColor: isDark ? 'rgba(249,115,22,0.18)' : '#fff7ed' },
                            ]}
                            onPress={() => handleDownloadDocument(doc)}
                            disabled={isDownloading}
                            activeOpacity={0.7}
                            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                          >
                            {isDownloading ? (
                              <ActivityIndicator size="small" color={Brand.orange} />
                            ) : (
                              <Feather name="download" size={14} color={Brand.orange} />
                            )}
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>
      )}

      {/* EDIT PROFILE MODAL (Sleek Bottom Sheet) */}
      {showEditModal && (
        <Modal
          visible={showEditModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowEditModal(false)}
        >
          <View style={styles.modalBackdrop}>
            <TouchableOpacity
              style={styles.modalDismiss}
              activeOpacity={1}
              onPress={() => setShowEditModal(false)}
            />
            <View style={[styles.modalSheet, { backgroundColor: sheetBg }]}>
              <View style={styles.modalGrabber} />

              <View style={styles.modalHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={[styles.modalIconDot, { backgroundColor: orangeAccent }]} />
                  <Text style={[styles.modalTitle, { color: textColor }]}>Edit Profile</Text>
                </View>
                <TouchableOpacity onPress={() => setShowEditModal(false)}>
                  <Feather name="x" size={20} color={textMutedColor} />
                </TouchableOpacity>
              </View>

              <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
                <View style={styles.fieldGroup}>
                  <Text style={[styles.modalFieldLabel, { color: textMutedColor }]}>FIRST NAME</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: inputBg, color: textColor }]}
                    value={editFirstName}
                    onChangeText={setEditFirstName}
                    placeholder="First Name"
                    placeholderTextColor={textMutedColor}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.modalFieldLabel, { color: textMutedColor }]}>LAST NAME</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: inputBg, color: textColor }]}
                    value={editLastName}
                    onChangeText={setEditLastName}
                    placeholder="Last Name"
                    placeholderTextColor={textMutedColor}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.modalFieldLabel, { color: textMutedColor }]}>PHONE NUMBER</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: inputBg, color: textColor }]}
                    value={editPhone}
                    onChangeText={setEditPhone}
                    placeholder="+91 XXXXX XXXXX"
                    placeholderTextColor={textMutedColor}
                    keyboardType="phone-pad"
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.modalFieldLabel, { color: textMutedColor }]}>DATE OF BIRTH (YYYY-MM-DD)</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: inputBg, color: textColor }]}
                    value={editDob}
                    onChangeText={setEditDob}
                    placeholder="1998-05-15"
                    placeholderTextColor={textMutedColor}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.modalFieldLabel, { color: textMutedColor }]}>ADDRESS</Text>
                  <TextInput
                    style={[styles.modalInput, styles.modalTextArea, { backgroundColor: inputBg, color: textColor }]}
                    value={editAddress}
                    onChangeText={setEditAddress}
                    placeholder="Residential address..."
                    placeholderTextColor={textMutedColor}
                    multiline
                    numberOfLines={3}
                  />
                </View>
              </ScrollView>

              <TouchableOpacity
                activeOpacity={0.88}
                onPress={handleSaveProfile}
                disabled={saving}
                style={[styles.modalPrimaryBtn, { backgroundColor: orangeAccent }]}
              >
                {saving ? (
                  <ActivityIndicator color="#ffffff" size="small" />
                ) : (
                  <Text style={styles.modalPrimaryBtnText}>Save Changes</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* CHANGE PASSWORD MODAL */}
      {showPasswordModal && (
        <Modal
          visible={showPasswordModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowPasswordModal(false)}
        >
          <View style={styles.modalBackdrop}>
            <TouchableOpacity
              style={styles.modalDismiss}
              activeOpacity={1}
              onPress={() => setShowPasswordModal(false)}
            />
            <View style={[styles.modalSheet, { backgroundColor: sheetBg }]}>
              <View style={styles.modalGrabber} />

              <View style={styles.modalHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={[styles.modalIconDot, { backgroundColor: orangeAccent }]} />
                  <Text style={[styles.modalTitle, { color: textColor }]}>Change Password</Text>
                </View>
                <TouchableOpacity onPress={() => setShowPasswordModal(false)}>
                  <Feather name="x" size={20} color={textMutedColor} />
                </TouchableOpacity>
              </View>

              <Text style={[styles.modalSub, { color: textMutedColor }]}>
                Ensure your account has a strong password with at least 6 characters.
              </Text>

              <View style={styles.fieldGroup}>
                <Text style={[styles.modalFieldLabel, { color: textMutedColor }]}>CURRENT PASSWORD</Text>
                <View style={[styles.pwWrap, { backgroundColor: inputBg }]}>
                  <TextInput
                    style={[styles.pwInput, { color: textColor }]}
                    value={currentPassword}
                    onChangeText={setCurrentPassword}
                    placeholder="••••••••"
                    placeholderTextColor={textMutedColor}
                    secureTextEntry={!showCurrentPw}
                  />
                  <TouchableOpacity onPress={() => setShowCurrentPw(!showCurrentPw)} style={styles.pwEye}>
                    <Feather name={showCurrentPw ? 'eye-off' : 'eye'} size={18} color={textMutedColor} />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.modalFieldLabel, { color: textMutedColor }]}>NEW PASSWORD</Text>
                <View style={[styles.pwWrap, { backgroundColor: inputBg }]}>
                  <TextInput
                    style={[styles.pwInput, { color: textColor }]}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    placeholder="New password (min 6 chars)"
                    placeholderTextColor={textMutedColor}
                    secureTextEntry={!showNewPw}
                  />
                  <TouchableOpacity onPress={() => setShowNewPw(!showNewPw)} style={styles.pwEye}>
                    <Feather name={showNewPw ? 'eye-off' : 'eye'} size={18} color={textMutedColor} />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.modalFieldLabel, { color: textMutedColor }]}>CONFIRM NEW PASSWORD</Text>
                <View style={[styles.pwWrap, { backgroundColor: inputBg }]}>
                  <TextInput
                    style={[styles.pwInput, { color: textColor }]}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="Repeat new password"
                    placeholderTextColor={textMutedColor}
                    secureTextEntry={!showNewPw}
                  />
                </View>
              </View>

              <TouchableOpacity
                activeOpacity={0.88}
                onPress={handleChangePassword}
                disabled={saving}
                style={[styles.modalPrimaryBtn, { backgroundColor: orangeAccent }]}
              >
                {saving ? (
                  <ActivityIndicator color="#ffffff" size="small" />
                ) : (
                  <Text style={styles.modalPrimaryBtnText}>Update Password</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* UPLOAD DOCUMENT MODAL */}
      {showUploadModal && (
        <Modal
          visible={showUploadModal}
          transparent
          animationType="fade"
          onRequestClose={() => {
            if (!uploadingDoc) setShowUploadModal(false);
          }}
        >
          <View style={styles.modalBackdrop}>
            <TouchableOpacity
              style={styles.modalDismiss}
              activeOpacity={1}
              onPress={() => {
                if (!uploadingDoc) setShowUploadModal(false);
              }}
            />
            <View style={[styles.modalSheet, { backgroundColor: sheetBg }]}>
              <View style={styles.modalGrabber} />

              <View style={styles.modalHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={[styles.modalIconDot, { backgroundColor: orangeAccent }]} />
                  <Text style={[styles.modalTitle, { color: textColor }]}>Upload Document</Text>
                </View>
                <TouchableOpacity
                  disabled={uploadingDoc}
                  onPress={() => setShowUploadModal(false)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Feather name="x" size={20} color={textMutedColor} />
                </TouchableOpacity>
              </View>

              <Text style={[styles.modalSub, { color: textMutedColor }]}>
                Upload identity proofs, contracts, or credentials for verification.
              </Text>

              <ScrollView style={{ maxHeight: 440 }} showsVerticalScrollIndicator={false}>
                {/* 1. Document Type Picker */}
                <View style={styles.fieldGroup}>
                  <Text style={[styles.modalFieldLabel, { color: textMutedColor }]}>DOCUMENT TYPE *</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.typeChipsScroll}
                  >
                    {docTypes.map((t) => {
                      const isSelected = selectedDocType === t.value;
                      return (
                        <TouchableOpacity
                          key={t.value}
                          style={[
                            styles.typeChip,
                            {
                              backgroundColor: isSelected
                                ? isDark ? 'rgba(249,115,22,0.2)' : '#fff7ed'
                                : inputBg,
                              borderColor: isSelected ? Brand.orange : dividerColor,
                            },
                          ]}
                          onPress={() => setSelectedDocType(t.value)}
                        >
                          <Text
                            style={[
                              styles.typeChipText,
                              {
                                color: isSelected ? Brand.orange : textColor,
                                fontWeight: isSelected ? '700' : '500',
                              },
                            ]}
                          >
                            {t.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>

                {/* 2. File Selector Box */}
                <View style={styles.fieldGroup}>
                  <Text style={[styles.modalFieldLabel, { color: textMutedColor }]}>CHOOSE FILE *</Text>
                  <TouchableOpacity
                    style={[
                      styles.filePickerBox,
                      {
                        backgroundColor: inputBg,
                        borderColor: selectedFile ? Brand.orange : dividerColor,
                      },
                    ]}
                    onPress={handlePickFile}
                    activeOpacity={0.7}
                  >
                    {selectedFile ? (
                      <View style={styles.fileSelectedRow}>
                        <View style={[styles.fileIconBox, { backgroundColor: isDark ? 'rgba(249,115,22,0.18)' : '#fff7ed' }]}>
                          <Feather name="file-text" size={20} color={Brand.orange} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.fileNameText, { color: textColor }]} numberOfLines={1}>
                            {selectedFile.name}
                          </Text>
                          <Text style={[styles.fileSizeText, { color: textMutedColor }]}>
                            {selectedFile.size ? `${(selectedFile.size / 1024).toFixed(1)} KB` : 'Selected'} • Tap to change
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => setSelectedFile(null)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                          <Feather name="x" size={18} color={textMutedColor} />
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <View style={styles.fileEmptyContent}>
                        <View style={[styles.fileUploadIconCircle, { backgroundColor: isDark ? 'rgba(249,115,22,0.14)' : '#fff7ed' }]}>
                          <Feather name="upload-cloud" size={24} color={Brand.orange} />
                        </View>
                        <Text style={[styles.fileUploadPrompt, { color: textColor }]}>
                          Tap to select file from device
                        </Text>
                        <Text style={[styles.fileUploadHint, { color: textMutedColor }]}>
                          PDF, Word, Excel, JPG, PNG (Max 50MB)
                        </Text>
                      </View>
                    )}
                  </TouchableOpacity>
                </View>

                {/* 3. Expiry Date (Optional) */}
                <View style={styles.fieldGroup}>
                  <Text style={[styles.modalFieldLabel, { color: textMutedColor }]}>EXPIRY DATE (OPTIONAL)</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: inputBg, color: textColor }]}
                    value={docExpiryDate}
                    onChangeText={setDocExpiryDate}
                    placeholder="YYYY-MM-DD (e.g. 2028-12-31)"
                    placeholderTextColor={textMutedColor}
                  />
                </View>

                {/* 4. Notes (Optional) */}
                <View style={styles.fieldGroup}>
                  <Text style={[styles.modalFieldLabel, { color: textMutedColor }]}>NOTES / REMARKS (OPTIONAL)</Text>
                  <TextInput
                    style={[styles.modalInput, styles.modalTextArea, { backgroundColor: inputBg, color: textColor }]}
                    value={docNotes}
                    onChangeText={setDocNotes}
                    placeholder="Add any verification notes or document serial number..."
                    placeholderTextColor={textMutedColor}
                    multiline
                  />
                </View>
              </ScrollView>

              <TouchableOpacity
                activeOpacity={0.88}
                onPress={handleUploadDocument}
                disabled={uploadingDoc || !selectedFile}
                style={[
                  styles.modalPrimaryBtn,
                  {
                    backgroundColor: orangeAccent,
                    opacity: uploadingDoc || !selectedFile ? 0.6 : 1,
                  },
                ]}
              >
                {uploadingDoc ? (
                  <ActivityIndicator color="#ffffff" size="small" />
                ) : (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Feather name="upload-cloud" size={16} color="#ffffff" />
                    <Text style={styles.modalPrimaryBtnText}>Upload Document</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* 4. PROFILE PHOTO ACTION MODAL (Edit, Remove, View) */}
      <Modal
        visible={showPhotoActionModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPhotoActionModal(false)}
      >
        <TouchableOpacity
          style={styles.photoActionOverlay}
          activeOpacity={1}
          onPress={() => setShowPhotoActionModal(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={[
              styles.photoActionSheet,
              { backgroundColor: sheetBg, borderTopColor: dividerColor },
            ]}
          >
            <View
              style={[
                styles.photoActionHandle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
            <Text style={[styles.photoActionTitle, { color: textColor }]}>
              Profile Photo
            </Text>

            {/* Option 1: View Photo */}
            <TouchableOpacity
              style={[
                styles.photoActionItem,
                { backgroundColor: isDark ? '#1a1a1a' : '#f8fafc' },
              ]}
              onPress={handleViewPhoto}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.photoActionIconBox,
                  { backgroundColor: isDark ? 'rgba(59, 130, 246, 0.15)' : '#eff6ff' },
                ]}
              >
                <Feather name="eye" size={18} color="#3b82f6" />
              </View>
              <Text style={[styles.photoActionItemText, { color: textColor }]}>
                View Profile Picture
              </Text>
              <Feather name="chevron-right" size={16} color={textMutedColor} />
            </TouchableOpacity>

            {/* Option 2: Choose from Gallery (Edit) */}
            <TouchableOpacity
              style={[
                styles.photoActionItem,
                { backgroundColor: isDark ? '#1a1a1a' : '#f8fafc' },
              ]}
              onPress={handlePickFromGallery}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.photoActionIconBox,
                  { backgroundColor: isDark ? 'rgba(249, 115, 22, 0.15)' : '#fff7ed' },
                ]}
              >
                <Feather name="image" size={18} color={orangeAccent} />
              </View>
              <Text style={[styles.photoActionItemText, { color: textColor }]}>
                {avatarUri ? 'Change from Gallery' : 'Upload from Gallery'}
              </Text>
              <Feather name="chevron-right" size={16} color={textMutedColor} />
            </TouchableOpacity>

            {/* Option 3: Take Photo with Camera (Edit) */}
            <TouchableOpacity
              style={[
                styles.photoActionItem,
                { backgroundColor: isDark ? '#1a1a1a' : '#f8fafc' },
              ]}
              onPress={handleTakePhoto}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.photoActionIconBox,
                  { backgroundColor: isDark ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5' },
                ]}
              >
                <Feather name="camera" size={18} color="#10b981" />
              </View>
              <Text style={[styles.photoActionItemText, { color: textColor }]}>
                Take Photo with Camera
              </Text>
              <Feather name="chevron-right" size={16} color={textMutedColor} />
            </TouchableOpacity>

            {/* Option 4: Remove Photo */}
            <TouchableOpacity
              style={[
                styles.photoActionItem,
                { backgroundColor: isDark ? 'rgba(239, 68, 68, 0.08)' : '#fef2f2' },
              ]}
              onPress={handleRemovePhoto}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.photoActionIconBox,
                  { backgroundColor: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fee2e2' },
                ]}
              >
                <Feather name="trash-2" size={18} color="#ef4444" />
              </View>
              <Text style={[styles.photoActionItemText, { color: '#ef4444' }]}>
                Remove Profile Picture
              </Text>
              <Feather name="chevron-right" size={16} color="#ef4444" />
            </TouchableOpacity>

            {/* Option 5: Cancel */}
            <TouchableOpacity
              style={[
                styles.photoActionCancelBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              onPress={() => setShowPhotoActionModal(false)}
              activeOpacity={0.7}
            >
              <Text style={[styles.photoActionCancelText, { color: textColor }]}>
                Cancel
              </Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* 5. VIEW PHOTO FULL SCREEN MODAL */}
      <Modal
        visible={showViewPhotoModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowViewPhotoModal(false)}
      >
        <View style={styles.viewPhotoOverlay}>
          {/* Top Bar */}
          <View style={styles.viewPhotoHeader}>
            <Text style={styles.viewPhotoTitle}>Profile Photo</Text>
            <TouchableOpacity
              style={styles.viewPhotoCloseBtn}
              onPress={() => setShowViewPhotoModal(false)}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Feather name="x" size={20} color="#ffffff" />
            </TouchableOpacity>
          </View>

          {/* Large Center Photo */}
          <View style={styles.viewPhotoImageContainer}>
            {avatarUri ? (
              <Image
                source={{ uri: avatarUri }}
                style={styles.viewPhotoLargeImage}
                resizeMode="cover"
              />
            ) : (
              <View
                style={[
                  styles.viewPhotoLargeFallback,
                  { backgroundColor: avatarFallbackBg, borderColor: Brand.orange },
                ]}
              >
                <Text style={[styles.viewPhotoLargeInitials, { color: orangeIconColor }]}>
                  {initials}
                </Text>
              </View>
            )}
          </View>

          {/* Bottom Info & Edit Button */}
          <View style={styles.viewPhotoFooter}>
            <Text style={styles.viewPhotoName}>{fullName}</Text>
            <Text style={styles.viewPhotoSub}>
              {profile.designation} • {profile.department}
            </Text>

            <TouchableOpacity
              style={styles.viewPhotoChangeBtn}
              activeOpacity={0.85}
              onPress={() => {
                setShowViewPhotoModal(false);
                setTimeout(() => setShowPhotoActionModal(true), 250);
              }}
            >
              <Feather name="edit-2" size={14} color="#ffffff" />
              <Text style={styles.viewPhotoChangeText}>Edit Photo</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingRight: 8,
  },
  backBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  headerPlaceholder: {
    width: 48,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },

  /* Cover Photo Banner (Reference: mobile-cover-image.png) */
  coverBannerWrap: {
    width: '100%',
    height: 155,
    position: 'relative',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  coverBannerImg: {
    width: '100%',
    height: '100%',
  },
  coverBannerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  coverBrandBadge: {
    position: 'absolute',
    top: 12,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  coverBrandDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Brand.orange,
  },
  coverBrandText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },

  /* Hero Section (Instagram / Modern Enterprise Style) */
  heroSection: {
    alignItems: 'center',
    paddingTop: 0,
    paddingBottom: 16,
    paddingHorizontal: 16,
  },
  avatarWrap: {
    position: 'relative',
    marginTop: -48,
    marginBottom: 12,
    alignSelf: 'center',
    zIndex: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
      web: {
        boxShadow: '0 4px 16px rgba(0,0,0,0.25)',
      },
    }),
  },
  avatarTouch: {
    position: 'relative',
  },
  avatarLoadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 48,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBadgeBtn: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 3,
      },
      android: {
        elevation: 5,
      },
      web: {
        boxShadow: '0 2px 8px rgba(0,0,0,0.28)',
      },
    }),
  },
  avatarImg: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3.5,
  },
  avatarFallback: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 32,
    fontWeight: '700',
  },
  heroNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroName: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  heroUsername: {
    fontSize: 13,
    marginTop: 2,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  tagPill: {
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 14,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 18,
    width: '100%',
  },
  primaryActionBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    backgroundColor: Brand.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: Brand.orange,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.28,
        shadowRadius: 6,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  primaryActionBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryActionBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryActionBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },

  /* Separation Line */
  dividerLine: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 12,
  },

  /* Section Block */
  sectionBlock: {
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  sectionHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  headingAccentBar: {
    width: 3,
    height: 13,
    borderRadius: 2,
    backgroundColor: Brand.orange,
    marginRight: 8,
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  infoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  infoIcon: {
    marginRight: 10,
    width: 18,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '400',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'right',
    maxWidth: '58%',
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
  },

  /* Document Row */
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  docTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  docSub: {
    fontSize: 12,
    marginTop: 2,
  },
  verifiedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: 'rgba(22,163,74,0.12)',
  },
  verifiedTagText: {
    color: '#16a34a',
    fontSize: 11,
    fontWeight: '600',
  },

  /* Enhanced Document Section */
  docCountBadge: {
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: 10,
  },
  docCountText: {
    fontSize: 11,
    fontWeight: '700',
  },
  uploadHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  uploadHeaderBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  docLoadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 24,
  },
  docLoadingText: {
    fontSize: 13,
  },
  emptyDocsBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  emptyDocsIconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyDocsTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  emptyDocsSub: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
    maxWidth: 280,
    marginBottom: 14,
  },
  emptyUploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
  },
  emptyUploadBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  docsListContainer: {
    marginTop: 4,
  },
  docLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    flex: 1,
    paddingRight: 8,
  },
  docIconBox: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  docTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 2,
  },
  docStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  docStatusText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  docMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  docMetaText: {
    fontSize: 11,
  },
  docNoteBubble: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    marginTop: 5,
  },
  docNoteText: {
    fontSize: 11,
    flex: 1,
  },
  docActionsCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  docActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  downloadActionBtn: {
    borderWidth: 1,
    borderColor: 'rgba(249,115,22,0.3)',
  },

  /* Upload Modal Styles */
  typeChipsScroll: {
    gap: 8,
    paddingVertical: 4,
  },
  typeChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  typeChipText: {
    fontSize: 12,
  },
  filePickerBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileEmptyContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileUploadIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  fileUploadPrompt: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  fileUploadHint: {
    fontSize: 11,
  },
  fileSelectedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  fileIconBox: {
    width: 38,
    height: 38,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileNameText: {
    fontSize: 13,
    fontWeight: '600',
  },
  fileSizeText: {
    fontSize: 11,
    marginTop: 2,
  },

  /* Modal Sheets */
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalDismiss: {
    flex: 1,
  },
  modalSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
  },
  modalGrabber: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#71717a',
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalIconDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  modalSub: {
    fontSize: 13,
    marginBottom: 16,
    lineHeight: 18,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  modalFieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  modalInput: {
    height: 44,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  modalTextArea: {
    height: 72,
    paddingTop: 10,
    textAlignVertical: 'top',
  },
  pwWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  pwInput: {
    flex: 1,
    height: '100%',
    fontSize: 14,
  },
  pwEye: {
    padding: 6,
  },
  modalPrimaryBtn: {
    height: 46,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  modalPrimaryBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },

  /* Profile Photo Action Sheet */
  photoActionOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  photoActionSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    paddingHorizontal: 16,
    borderTopWidth: 1,
  },
  photoActionHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  photoActionTitle: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 14,
  },
  photoActionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 14,
    marginBottom: 8,
    gap: 12,
  },
  photoActionIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoActionItemText: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  photoActionCancelBtn: {
    marginTop: 6,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoActionCancelText: {
    fontSize: 14,
    fontWeight: '700',
  },

  /* View Photo Full Screen Modal */
  viewPhotoOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'space-between',
    paddingVertical: Platform.OS === 'ios' ? 48 : 24,
    paddingHorizontal: 16,
  },
  viewPhotoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  viewPhotoTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  viewPhotoCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewPhotoImageContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  viewPhotoLargeImage: {
    width: '90%',
    aspectRatio: 1,
    maxWidth: 340,
    maxHeight: 340,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  viewPhotoLargeFallback: {
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewPhotoLargeInitials: {
    fontSize: 72,
    fontWeight: '800',
  },
  viewPhotoFooter: {
    alignItems: 'center',
    paddingBottom: 16,
    gap: 6,
  },
  viewPhotoName: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  viewPhotoSub: {
    color: '#94a3b8',
    fontSize: 12,
  },
  viewPhotoChangeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    marginTop: 8,
  },
  viewPhotoChangeText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});
