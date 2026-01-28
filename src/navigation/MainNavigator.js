import React from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import Ionicons from 'react-native-vector-icons/Ionicons';
import ProfileScreen from '../screens/Profile/ProfileScreen';
import LeadsScreen from '../screens/Leads/LeadsScreen';
import ExpenseScreen from '../screens/Expense/ExpenseScreen';
import {COLORS} from '../constants/theme';

const Tab = createBottomTabNavigator();

const MainNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
        },
        headerStyle: {
          backgroundColor: COLORS.primary,
        },
        headerTintColor: COLORS.surface,
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}>
      <Tab.Screen
        name="Leads"
        component={LeadsScreen}
        options={{
          title: 'Leads',
          tabBarLabel: 'Leads',
          tabBarIcon: ({focused, color, size}) => (
            <Ionicons
              name={focused ? 'people' : 'people-outline'}
              size={Number(size) || 24}
              color={color || COLORS.primary}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Expense"
        component={ExpenseScreen}
        options={{
          title: 'Add Expense',
          tabBarLabel: 'Expense',
          tabBarIcon: ({focused, color, size}) => (
            <Ionicons
              name={focused ? 'wallet' : 'wallet-outline'}
              size={Number(size) || 24}
              color={color || COLORS.primary}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: 'Profile',
          tabBarLabel: 'Profile',
          tabBarIcon: ({focused, color, size}) => (
            <Ionicons
              name={focused ? 'person' : 'person-outline'}
              size={Number(size) || 24}
              color={color || COLORS.primary}
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

export default MainNavigator;
