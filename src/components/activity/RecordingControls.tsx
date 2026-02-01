import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, spacing, borderRadius, fontSize, fontWeight } from '@/utils/theme';

interface RecordingControlsProps {
  isRecording: boolean;
  isPaused: boolean;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
}

export function RecordingControls({
  isRecording,
  isPaused,
  onStart,
  onPause,
  onResume,
  onStop,
}: RecordingControlsProps) {
  return (
    <View style={styles.container}>
      <View style={styles.buttonRow}>
        {!isRecording ? (
          <TouchableOpacity
            style={[styles.button, styles.startButton]}
            onPress={onStart}
            activeOpacity={0.8}
          >
            <Text style={styles.startButtonText}>Démarrer</Text>
          </TouchableOpacity>
        ) : (
          <>
            {isPaused ? (
              <TouchableOpacity
                style={[styles.button, styles.startButton]}
                onPress={onResume}
                activeOpacity={0.8}
              >
                <Text style={styles.startButtonText}>Reprendre</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.button, styles.pauseButton]}
                onPress={onPause}
                activeOpacity={0.8}
              >
                <Text style={styles.pauseButtonText}>Pause</Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </View>

      {isRecording && (
        <TouchableOpacity style={styles.stopButton} onPress={onStop}>
          <Text style={styles.stopButtonText}>Arrêter</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.md,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  button: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: borderRadius.md,
    minWidth: 120,
    alignItems: 'center',
  },
  startButton: {
    backgroundColor: colors.primary,
  },
  startButtonText: {
    color: colors.buttonText,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
  pauseButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.primary,
  },
  pauseButtonText: {
    color: colors.primary,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
  stopButton: {
    paddingVertical: spacing.sm,
  },
  stopButtonText: {
    color: colors.textMuted,
    fontSize: fontSize.md,
  },
});
