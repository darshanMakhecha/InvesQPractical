import React, {useState, useEffect, useRef, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Platform,
  PermissionsAndroid,
  Animated,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {launchCamera, launchImageLibrary} from 'react-native-image-picker';
import Input from '../../components/Input';
import Button from '../../components/Button';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../../constants/theme';
import {ocrService} from '../../services/ocrService';
import {getCurrentDate} from '../../utils/dateUtils';

const AUTO_OCR_DELAY_MS = 800;

const getInitialFormData = () => ({
  title: '',
  amount: '',
  date: '',
  category: '',
  notes: '',
  rawText: '',
});

const ExpenseScreen = () => {
  const [formData, setFormData] = useState(getInitialFormData());
  const [receiptImage, setReceiptImage] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [ocrWarnings, setOcrWarnings] = useState([]);
  const [ocrSuccess, setOcrSuccess] = useState(false);
  const [ocrError, setOcrError] = useState(null);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const processingRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      return () => {
        setFormData(getInitialFormData());
        setReceiptImage(null);
        setOcrWarnings([]);
        setOcrSuccess(false);
        setOcrError(null);
        setProcessing(false);
        processingRef.current = false;
      };
    }, []),
  );

  const requestCameraPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Camera Permission',
            message: 'This app needs camera access to capture receipts',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          },
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
    return true;
  };

  const handleImagePicker = () => {
    Alert.alert(
      'Select Receipt Image',
      'Choose an option',
      [
        {
          text: 'Camera',
          onPress: () => openCamera(),
        },
        {
          text: 'Gallery',
          onPress: () => openGallery(),
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ],
    );
  };

  const openCamera = async () => {
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) {
      Alert.alert('Permission Denied', 'Camera permission is required');
      return;
    }

    const options = {
      mediaType: 'photo',
      quality: 0.8,
      saveToPhotos: false,
      includeBase64: false,
    };

    launchCamera(options, response => {
      if (response.didCancel) {
        return;
      }
      if (response.errorCode) {
        Alert.alert('Error', response.errorMessage || 'Failed to open camera');
        return;
      }
      if (response.assets && response.assets[0]) {
        setFormData(getInitialFormData());
        setReceiptImage(response.assets[0]);
        setOcrWarnings([]);
        setOcrSuccess(false);
        setOcrError(null);
      }
    });
  };

  useEffect(() => {
    if (!receiptImage || processingRef.current) return;
    const timer = setTimeout(() => {
      runOCR(receiptImage);
    }, AUTO_OCR_DELAY_MS);
    return () => clearTimeout(timer);
  }, [receiptImage]);

  const openGallery = () => {
    const options = {
      mediaType: 'photo',
      quality: 0.8,
      includeBase64: false,
    };

    launchImageLibrary(options, response => {
      if (response.didCancel) {
        return;
      }
      if (response.errorCode) {
        Alert.alert('Error', response.errorMessage || 'Failed to open gallery');
        return;
      }
      if (response.assets && response.assets[0]) {
        setFormData(getInitialFormData());
        setReceiptImage(response.assets[0]);
        setOcrWarnings([]);
        setOcrSuccess(false);
        setOcrError(null);
      }
    });
  };

  const runOCR = async (image) => {
    if (!image?.uri) {
      setOcrError('No image selected.');
      return;
    }

    processingRef.current = true;
    setProcessing(true);
    setOcrWarnings([]);
    setOcrSuccess(false);
    setOcrError(null);
    progressAnim.setValue(0);

    Animated.timing(progressAnim, {
      toValue: 0.9,
      duration: 2000,
      useNativeDriver: false,
    }).start();

    try {
      const result = await ocrService.processReceipt(image.uri);

      if (result.success && result.data != null) {
        const formattedData = ocrService.formatExtractedData(result.data);

        setFormData(prev => {
          const next = {
            ...prev,
            rawText: result.rawText || prev.rawText,
          };
          if (formattedData.title !== '') next.title = formattedData.title;
          if (formattedData.amount !== '') next.amount = formattedData.amount;
          if (formattedData.date !== '') next.date = formattedData.date;
          if (formattedData.category !== '') next.category = formattedData.category;
          if (formattedData.notes !== '') next.notes = formattedData.notes;
          return next;
        });

        const validation = ocrService.validateExtractedData(result.data);
        const hasAnyData =
          Boolean(formattedData.amount) ||
          Boolean(formattedData.date) ||
          Boolean(formattedData.title);

        if (hasAnyData) {
          setOcrSuccess(true);
          setOcrWarnings(validation.warnings || []);
        } else {
          setOcrWarnings(['No structured data found. Please fill manually.']);
        }
      } else {
        const errMsg = result?.error || 'No text detected in image.';
        setOcrError(errMsg);
        setOcrWarnings([]);
      }
    } catch (error) {
      const errMsg = error?.message || 'OCR failed. Please enter details manually.';
      setOcrError(errMsg);
      setOcrSuccess(false);
      setOcrWarnings([]);
    } finally {
      processingRef.current = false;
      setProcessing(false);
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: false,
      }).start();
    }
  };

  const handleProcessOCR = () => {
    if (!receiptImage) {
      Alert.alert('No Image', 'Please select a receipt image first');
      return;
    }
    runOCR(receiptImage);
  };

  const handleSubmit = () => {
    if (!formData.title || !formData.amount) {
      Alert.alert('Validation Error', 'Title and Amount are required');
      return;
    }
    if (isNaN(parseFloat(formData.amount))) {
      Alert.alert('Validation Error', 'Amount must be a valid number');
      return;
    }
    Alert.alert(
      'Success',
      `Expense submitted successfully!\n\nTitle: ${formData.title}\nAmount: $${formData.amount}\nDate: ${formData.date}\n\nNote: API endpoint not configured yet.`,
    );
    setFormData(getInitialFormData());
    setReceiptImage(null);
    setOcrWarnings([]);
    setOcrSuccess(false);
    setOcrError(null);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Add Expense</Text>
        <View style={styles.imageSection}>
          <Text style={styles.sectionTitle}>Receipt Image</Text>
          
          {receiptImage ? (
            <View style={styles.imageContainer}>
              <Image
                source={{uri: receiptImage.uri}}
                style={styles.receiptImage}
                resizeMode="cover"
              />
              <TouchableOpacity
                style={styles.changeImageButton}
                onPress={handleImagePicker}>
                <Text style={styles.changeImageText}>Change Image</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.uploadButton}
              onPress={handleImagePicker}>
              <Text style={styles.uploadText}>📷 Upload Receipt</Text>
              <Text style={styles.uploadSubtext}>
                Tap to capture or select from gallery
              </Text>
            </TouchableOpacity>
          )}

          {receiptImage && (
            <Button
              title={processing ? 'Processing...' : '🔍 Extract Data with ML Kit OCR'}
              onPress={handleProcessOCR}
              disabled={processing}
              loading={processing}
              style={styles.ocrButton}
            />
          )}

          {processing && (
            <View style={styles.processingContainer}>
              <View style={styles.progressBarTrack}>
                <Animated.View
                  style={[
                    styles.progressBarFill,
                    {
                      width: progressAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0%', '100%'],
                      }),
                    },
                  ]}
                />
              </View>
              <ActivityIndicator size="large" color={COLORS.primary} style={styles.progressSpinner} />
              <Text style={styles.processingText}>
                Reading receipt...
              </Text>
              <Text style={styles.processingSubtext}>
                Extracting amount, date & merchant
              </Text>
            </View>
          )}

          {ocrError != null && ocrError !== '' && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorTitle}>⚠️ OCR could not read receipt</Text>
              <Text style={styles.errorText}>{ocrError}</Text>
              <View style={styles.errorActions}>
                <TouchableOpacity
                  style={styles.retryButton}
                  onPress={() => {
                    setOcrError(null);
                    runOCR(receiptImage);
                  }}
                  disabled={processing}>
                  <Text style={styles.retryButtonText}>Retry OCR</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.dismissErrorButton}
                  onPress={() => setOcrError(null)}>
                  <Text style={styles.dismissErrorText}>Fill manually</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {ocrSuccess && (
            <View style={styles.successContainer}>
              <Text style={styles.successTitle}>✅ Data extracted</Text>
              <Text style={styles.successText}>
                Fields are prefilled. Review and edit as needed, then submit.
              </Text>
            </View>
          )}

          {ocrWarnings.length > 0 && (
            <View style={styles.warningContainer}>
              <Text style={styles.warningTitle}>⚠️ OCR Warnings:</Text>
              {ocrWarnings.map((warning, index) => (
                <Text key={index} style={styles.warningText}>
                  • {warning}
                </Text>
              ))}
              <Text style={styles.warningNote}>
                Please review and fill the missing fields manually.
              </Text>
            </View>
          )}
        </View>
        <View style={styles.formSection}>
          <Text style={styles.sectionTitle}>Expense Details</Text>

          {receiptImage && (
            <View style={styles.receiptFieldRow}>
              <Text style={styles.receiptFieldLabel}>Receipt Image</Text>
              <Text style={styles.receiptFieldValue}>Attached</Text>
            </View>
          )}

          <Input
            label="Title / Merchant *"
            value={formData.title}
            onChangeText={text => setFormData({...formData, title: text})}
            placeholder="e.g., Office Supplies, Restaurant"
          />

          <Input
            label="Amount *"
            value={formData.amount}
            onChangeText={text => setFormData({...formData, amount: text})}
            placeholder="0.00"
            keyboardType="decimal-pad"
          />

          <Input
            label="Date"
            value={formData.date}
            onChangeText={text => setFormData({...formData, date: text})}
            placeholder="YYYY-MM-DD"
          />

          <Input
            label="Category"
            value={formData.category}
            onChangeText={text => setFormData({...formData, category: text})}
            placeholder="e.g., Office, Travel, Meals, Entertainment"
          />

          <Input
            label="Notes"
            value={formData.notes}
            onChangeText={text => setFormData({...formData, notes: text})}
            placeholder="Additional notes, tax info, etc..."
            multiline
            numberOfLines={4}
          />

          <Button
            title="Submit Expense"
            onPress={handleSubmit}
            style={styles.submitButton}
          />
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: SPACING.lg,
  },
  title: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  imageSection: {
    marginBottom: SPACING.xl,
  },
  imageContainer: {
    alignItems: 'center',
  },
  receiptImage: {
    width: '100%',
    height: 300,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  changeImageButton: {
    padding: SPACING.sm,
  },
  changeImageText: {
    color: COLORS.primary,
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
  },
  uploadButton: {
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 150,
  },
  uploadText: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.primary,
    fontWeight: '600',
    marginBottom: SPACING.xs,
  },
  uploadSubtext: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  ocrButton: {
    marginTop: SPACING.md,
  },
  processingContainer: {
    alignItems: 'center',
    padding: SPACING.lg,
    backgroundColor: COLORS.primary + '10',
    borderRadius: BORDER_RADIUS.md,
    marginTop: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.primary + '30',
  },
  progressBarTrack: {
    height: 6,
    backgroundColor: COLORS.border,
    borderRadius: 3,
    overflow: 'hidden',
    width: '100%',
    marginBottom: SPACING.md,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },
  progressSpinner: {
    marginVertical: SPACING.sm,
  },
  processingText: {
    marginTop: SPACING.sm,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    textAlign: 'center',
    fontWeight: '600',
  },
  processingSubtext: {
    marginTop: SPACING.xs,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  successContainer: {
    backgroundColor: COLORS.success + '20',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginTop: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.success,
  },
  successTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.success,
    marginBottom: SPACING.xs,
  },
  successText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
  },
  warningContainer: {
    backgroundColor: COLORS.warning + '20',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginTop: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.warning,
  },
  warningTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.warning,
    marginBottom: SPACING.xs,
  },
  warningText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  warningNote: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
    fontStyle: 'italic',
  },
  errorContainer: {
    backgroundColor: COLORS.errorLight || COLORS.danger + '15',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginTop: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.error,
  },
  errorTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.error,
    marginBottom: SPACING.xs,
  },
  errorText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  errorActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  retryButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.sm,
  },
  retryButtonText: {
    color: COLORS.surface,
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
  },
  dismissErrorButton: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
  },
  dismissErrorText: {
    color: COLORS.textSecondary,
    fontSize: FONT_SIZES.sm,
  },
  formSection: {
    marginTop: SPACING.lg,
  },
  receiptFieldRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  receiptFieldLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  receiptFieldValue: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: '600',
  },
  submitButton: {
    marginTop: SPACING.lg,
  },
});

export default ExpenseScreen;
