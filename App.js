import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';

const Tab = createBottomTabNavigator();

export default function App() {
  const [projects, setProjects] = useState([
    { id: 1, name: 'Spare room', completed: false, segments: [
      { id: 1, name: 'Sort items', done: true },
      { id: 2, name: 'Pack donations', done: false },
      { id: 3, name: 'Deep clean', done: false }
    ]}
  ]);

  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <Tab.Navigator
        screenOptions={{
          tabBarActiveTintColor: '#C97B7B',
          tabBarInactiveTintColor: '#6B5E58',
          headerStyle: { backgroundColor: '#FDF8F3' },
          headerTitleStyle: { color: '#3A3330' }
        }}
      >
        <Tab.Screen name="Home" component={HomeScreen} />
        <Tab.Screen name="Day" component={DayScreen} />
        <Tab.Screen name="Projects">
          {() => <ProjectsScreen projects={projects} setProjects={setProjects} />}
        </Tab.Screen>
        <Tab.Screen name="Saved" component={SavedScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Today</Text>
      <Text style={styles.subtitle}>Next up and day summary will appear here.</Text>
    </View>
  );
}

function DayScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Day</Text>
      <Text style={styles.subtitle}>Timeline and 3-day navigation go here.</Text>
    </View>
  );
}

function ProjectsScreen({ projects, setProjects }) {
  const addProject = () => {
    if (projects.length >= 3) {
      Alert.alert('Limit reached', 'You can have up to 3 active projects.');
      return;
    }
    setProjects([
      ...projects,
      { id: Date.now(), name: 'New project', completed: false, segments: [] }
    ]);
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Projects</Text>
      {projects.map(p => (
        <View key={p.id} style={styles.card}>
          <Text style={styles.cardTitle}>{p.name}{p.completed ? ' ✓' : ''}</Text>
          <Text style={styles.subtitle}>
            {(p.segments || []).filter(s => s.done).length} / {(p.segments || []).length} steps
          </Text>
        </View>
      ))}
      {projects.length < 3 && (
        <TouchableOpacity style={styles.button} onPress={addProject}>
          <Text style={styles.buttonText}>+ New project</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

function SavedScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Saved</Text>
      <Text style={styles.subtitle}>Reusable chores, downtime, errands, and commitments.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FDF8F3', padding: 20 },
  title: { fontSize: 28, fontWeight: '600', marginBottom: 12, color: '#3A3330' },
  subtitle: { color: '#6B5E58', marginBottom: 8 },
  card: { backgroundColor: '#FFFFFF', padding: 16, borderRadius: 16, marginBottom: 12 },
  cardTitle: { fontWeight: '600', fontSize: 16, marginBottom: 4 },
  button: { backgroundColor: '#F4C7C3', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  buttonText: { color: 'white', fontWeight: '600' }
});
