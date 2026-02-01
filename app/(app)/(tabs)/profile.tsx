import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
  TextInput,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, Toggle } from '@/components/ui';
import { useAuthStore } from '@/store/authStore';
import { locationService } from '@/services/location';
import { PermissionStatus } from '@/types/models';
import { colors, spacing, fontSize, fontWeight, borderRadius } from '@/utils/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, updateProfile, logout, isLoading } = useAuthStore();

  const [permissions, setPermissions] = useState<PermissionStatus>({
    locationForeground: 'undetermined',
    locationBackground: 'undetermined',
    notifications: 'undetermined',
  });
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editField, setEditField] = useState<'name' | 'email'>('name');
  const [editValue, setEditValue] = useState('');

  useEffect(() => {
    checkPermissions();
  }, []);

  const checkPermissions = async () => {
    const status = await locationService.checkPermissions();
    setPermissions(status);
  };

  const handleToggleLocation = async () => {
    if (permissions.locationForeground === 'granted') {
      // Open settings to revoke permission
      Alert.alert(
        'Permission de localisation',
        "Pour désactiver l'accès à la localisation, veuillez aller dans les paramètres de votre appareil.",
        [
          { text: 'Annuler', style: 'cancel' },
          { text: 'Ouvrir les paramètres', onPress: () => Linking.openSettings() },
        ]
      );
    } else {
      const result = await locationService.requestPermissions();
      setPermissions(result);
    }
  };

  const handleEdit = (field: 'name' | 'email') => {
    setEditField(field);
    setEditValue(field === 'name' ? user?.name ?? '' : user?.email ?? '');
    setEditModalVisible(true);
  };

  const handleSaveEdit = async () => {
    if (!editValue.trim()) {
      Alert.alert('Erreur', `${editField === 'name' ? 'Le nom' : "L'email"} ne peut pas être vide`);
      return;
    }

    try {
      await updateProfile({ [editField]: editValue.trim() });
      setEditModalVisible(false);
    } catch (error) {
      Alert.alert(
        'Erreur',
        error instanceof Error ? error.message : 'Impossible de mettre à jour le profil'
      );
    }
  };

  const handleLogout = () => {
    Alert.alert('Déconnexion', 'Êtes-vous sûr de vouloir vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Déconnexion',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Paramètres</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <Text style={styles.sectionTitle}>Informations personnelles</Text>

        <View style={styles.infoRow}>
          <View>
            <Text style={styles.infoLabel}>Nom</Text>
            <TouchableOpacity onPress={() => handleEdit('name')}>
              <Text style={styles.editLink}>Modifier</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.infoValue}>{user?.name ?? '-'}</Text>
        </View>

        <View style={styles.infoRow}>
          <View>
            <Text style={styles.infoLabel}>Email</Text>
            <TouchableOpacity onPress={() => handleEdit('email')}>
              <Text style={styles.editLink}>Modifier</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.infoValue} numberOfLines={1} ellipsizeMode="middle">
            {user?.email ?? '-'}
          </Text>
        </View>

        <Text style={[styles.sectionTitle, { marginTop: spacing.xl }]}>
          Permissions
        </Text>

        <Toggle
          label="Localisation"
          description="Autoriser l'application à accéder à votre position"
          value={permissions.locationForeground === 'granted'}
          onValueChange={handleToggleLocation}
        />

        <View style={styles.logoutContainer}>
          <Button
            title="Déconnexion"
            variant="secondary"
            onPress={handleLogout}
            loading={isLoading}
          />
        </View>
      </ScrollView>

      <Modal
        visible={editModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Modifier {editField === 'name' ? 'le nom' : "l'email"}
            </Text>

            <TextInput
              style={styles.modalInput}
              value={editValue}
              onChangeText={setEditValue}
              placeholder={editField === 'name' ? 'Entrez le nom' : "Entrez l'email"}
              placeholderTextColor={colors.inputPlaceholder}
              autoCapitalize={editField === 'name' ? 'words' : 'none'}
              keyboardType={editField === 'email' ? 'email-address' : 'default'}
              autoFocus
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setEditModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveButton}
                onPress={handleSaveEdit}
              >
                <Text style={styles.modalSaveText}>Enregistrer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  backButton: {
    padding: spacing.sm,
    marginLeft: -spacing.sm,
  },
  title: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  placeholder: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  infoLabel: {
    fontSize: fontSize.md,
    color: colors.textPrimary,
    fontWeight: fontWeight.medium,
  },
  editLink: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  infoValue: {
    fontSize: fontSize.md,
    color: colors.textPrimary,
    maxWidth: '60%',
    textAlign: 'right',
  },
  logoutContainer: {
    marginTop: spacing.xl * 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalContent: {
    width: '100%',
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
  },
  modalTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  modalInput: {
    backgroundColor: colors.inputBackground,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    fontSize: fontSize.md,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.md,
  },
  modalCancelButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  modalCancelText: {
    color: colors.textMuted,
    fontSize: fontSize.md,
  },
  modalSaveButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.md,
  },
  modalSaveText: {
    color: colors.buttonText,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
});
