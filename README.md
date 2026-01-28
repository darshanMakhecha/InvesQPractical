# LeadTracker - React Native Mobile Application

A production-ready React Native mobile application for lead management and expense tracking with OCR capabilities.

## 📱 Features

- **Authentication**: Secure login with token-based authentication
- **Profile Management**: View user profile and logout functionality
- **Lead Listing**: Browse leads with search and pagination
- **OCR Expense Tracking**: Capture receipts and auto-extract expense data using OCR

## 🏗️ Architecture

### Clean, Modular Structure

```
LeadTracker/
├── src/
│   ├── api/              # API services and axios configuration
│   │   ├── apiClient.js  # Axios instance with interceptors
│   │   ├── authService.js
│   │   └── leadsService.js
│   ├── components/       # Reusable UI components
│   │   ├── Button.js
│   │   ├── Input.js
│   │   ├── LoadingSpinner.js
│   │   └── LeadItem.js
│   ├── navigation/       # Navigation configuration
│   │   ├── AppNavigator.js
│   │   ├── AuthNavigator.js
│   │   └── MainNavigator.js
│   ├── screens/          # Screen components
│   │   ├── Auth/
│   │   │   └── LoginScreen.js
│   │   ├── Profile/
│   │   │   └── ProfileScreen.js
│   │   ├── Leads/
│   │   │   └── LeadsScreen.js
│   │   └── Expense/
│   │       └── ExpenseScreen.js
│   ├── store/            # Redux store and slices
│   │   ├── store.js
│   │   └── slices/
│   │       ├── authSlice.js
│   │       └── leadsSlice.js
│   ├── services/         # Business logic services
│   │   └── ocrService.js
│   ├── utils/            # Utility functions
│   │   ├── storage.js
│   │   ├── validation.js
│   │   └── dateUtils.js
│   └── constants/        # App constants
│       ├── api.js
│       └── theme.js
└── App.js               # Root component
```

### Key Architectural Decisions

1. **Feature-Based Organization**: Code is organized by feature (Auth, Profile, Leads, Expense) for better maintainability
2. **Centralized API Layer**: All API calls go through a single axios instance with interceptors
3. **Redux State Management**: Global state managed with Redux Toolkit
4. **Secure Storage**: Tokens stored using react-native-encrypted-storage
5. **Reusable Components**: Common UI components for consistency

## 🚀 Setup Instructions

### Prerequisites

- Node.js >= 18
- React Native development environment set up
- For iOS: Xcode and CocoaPods
- For Android: Android Studio and SDK

### Step 1: Install Dependencies

```bash
cd LeadTracker
npm install
```

### Step 2: Install iOS Pods (iOS only)

```bash
cd ios
pod install
cd ..
```

### Step 3: Run the Application

**For Android:**
```bash
npm run android
```

**For iOS:**
```bash
npm run ios
```

**Start Metro Bundler (if not started automatically):**
```bash
npm start
```

## 🔐 API Integration

### Base Configuration

The app is configured to use the InvesqCRM API:

- **Base URL**: `https://api-invesqcrm.rundfunkbeitragservice.com`
- **Authentication**: Bearer token (stored securely)

### Endpoints

1. **Login** - `POST /api/login`
   ```json
   {
     "email": "invesqtest@email.com",
     "password": "12345678"
   }
   ```

2. **Profile** - `GET /api/profile`
   - Requires: Bearer token in Authorization header

3. **Leads** - `GET /api/leads`
   - Query params: `page`, `per_page`, `search`, `sortBy`, `sortDirection`
   - Requires: Bearer token

### API Client Features

- **Automatic Token Injection**: Auth token automatically added to requests
- **Error Handling**: Centralized error handling with user-friendly messages
- **Request/Response Interceptors**: Logging and transformation
- **401 Handling**: Automatic logout on unauthorized requests

## 📸 OCR Implementation

### OCR Service

The app uses **Google ML Kit** (native) for receipt text extraction:

- **Provider**: react-native-mlkit-ocr
- **Type**: Native on-device OCR
- **Supported**: Both iOS and Android
- **Offline**: Works completely offline
- **Features**:
  - Native ML Kit text recognition
  - High accuracy text extraction
  - Auto-detection of amount, date, merchant, tax, and time
  - Multiple currency and date format support
  - Graceful fallback on failure

### OCR Flow

1. User captures/selects receipt image
2. Image processed by ML Kit (on-device)
3. Text extracted and parsed with advanced patterns
4. Form fields auto-filled with extracted data
5. User can review and edit before submission

### Extracted Fields

- **Amount**: Detected using multiple currency patterns (total, subtotal)
- **Date**: Multiple date format support (DD/MM/YYYY, YYYY-MM-DD, Month DD YYYY, etc.)
- **Merchant**: Usually first line or largest text block
- **Tax/GST**: Automatically detected if present
- **Time**: Transaction time if available
- **Phone**: Merchant phone number if present

### Advanced Pattern Matching

The OCR service uses sophisticated regex patterns to extract:
- Currency amounts with various formats ($, ₹, €, £)
- Decimal and comma-separated numbers
- Total, subtotal, tax amounts
- Multiple date formats
- Merchant names with special character handling

### Error Handling

- Network failures → Not applicable (works offline)
- Partial extraction → Warnings shown, manual completion required
- Complete failure → User notified, can proceed manually
- Permission denied → Graceful error message

## 🎨 UI/UX Features

- **Clean Design**: Modern, professional interface
- **Loading States**: Spinners and progress indicators
- **Error Messages**: User-friendly error displays with retry options
- **Empty States**: Helpful messages when no data available
- **Pull-to-Refresh**: Refresh leads list
- **Infinite Scroll**: Automatic pagination on scroll

## 🔒 Security

- **Encrypted Storage**: Tokens stored using react-native-encrypted-storage
- **Secure API Calls**: HTTPS only
- **Token Expiry Handling**: Automatic logout on 401
- **Input Validation**: Client-side validation for all forms

## 📱 Platform-Specific Configurations

### Android Permissions (AndroidManifest.xml)

- `INTERNET` - API calls
- `CAMERA` - Receipt capture
- `READ_EXTERNAL_STORAGE` - Image selection
- `WRITE_EXTERNAL_STORAGE` - Image saving

### iOS Permissions (Info.plist)

- `NSCameraUsageDescription` - Camera access for receipts
- `NSPhotoLibraryUsageDescription` - Photo library access
- `NSPhotoLibraryAddUsageDescription` - Save to photo library

## 🧪 Testing Credentials

```
Email: invesqtest@email.com
Password: 12345678
```

## 📝 Assumptions & Limitations

### Assumptions

1. **API Response Format**: Assumed standard REST API responses with `data`, `user`, `token` fields
2. **Lead Data Structure**: Assumed leads have `id`, `name`, `email`, `phone`, `status`, `source`, `created_at`
3. **Pagination**: Assumed Laravel-style pagination with `meta` object
4. **Token Format**: Assumed Bearer token authentication

### Limitations

1. **Expense API**: No expense submission endpoint provided - form validates but doesn't submit
2. **OCR Accuracy**: Depends on receipt quality and OCR.space API limits
3. **Offline Support**: No offline mode implemented
4. **Image Optimization**: Basic image compression, could be enhanced
5. **Profile Editing**: Read-only profile, no edit functionality

### Known Issues

1. **TypeScript Files**: Project was created with TypeScript but converted to JavaScript - some TS config files remain
2. **Tab Icons**: Tab bar icons not implemented (can add react-native-vector-icons)
3. **ML Kit**: First-time OCR may be slower as ML Kit downloads models

## 🔧 Troubleshooting

### Common Issues

**1. Metro Bundler Issues**
```bash
npm start -- --reset-cache
```

**2. iOS Build Errors**
```bash
cd ios
pod deintegrate
pod install
cd ..
```

**3. Android Build Errors**
```bash
cd android
./gradlew clean
cd ..
```

**4. Permission Errors**
- Make sure permissions are added to AndroidManifest.xml and Info.plist
- Rebuild the app after adding permissions

## 🚀 Future Enhancements

1. **Profile Editing**: Allow users to update profile information
2. **Lead Details**: Detailed view for individual leads
3. **Expense History**: View submitted expenses
4. **Offline Mode**: Cache data for offline access
5. **Push Notifications**: Real-time updates
6. **Dark Mode**: Theme switching
7. **Biometric Auth**: Fingerprint/Face ID login
8. **Export Data**: Export leads/expenses to CSV

## 📚 Tech Stack

- **Framework**: React Native 0.77.0
- **Language**: JavaScript (ES6+)
- **State Management**: Redux Toolkit
- **Navigation**: React Navigation v6
- **API Client**: Axios
- **Storage**: React Native Encrypted Storage
- **Image Picker**: react-native-image-picker
- **OCR**: react-native-mlkit-ocr (Google ML Kit)
- **Utilities**: Lodash

## 👨‍💻 Development

### Code Style

- ES6+ JavaScript
- Functional components with hooks
- Redux Toolkit for state management
- Async/await for asynchronous operations

### Best Practices

- Component reusability
- Separation of concerns
- Error boundary implementation
- Performance optimizations (FlatList, debounce)
- Secure credential handling

## 📄 License

This project is for demonstration purposes.

---

**Built with ❤️ using React Native**
