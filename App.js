import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, TextInput } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';

const Tab = createBottomTabNavigator();

const STARTER_ITEMS = [
  { name: 'Laundry', type: 'chore', duration: 60 },
  { name: 'Tidy kitchen', type: 'chore', duration: 30 },
  { name: 'Prayer', type: 'downtime', duration: 15 },
  { name: 'Bible study', type: 'downtime', duration: 30 },
  { name: 'Grocery shopping', type: 'errand', duration: 60 },
  { name: 'Work shift', type: 'commitment', duration: 240 },
  { name: 'Meal prep', type: 'chore', duration: 45 },
  { name: 'Family time', type: 'downtime', duration: 60 },
];

const DAY_START = 6 * 60;
const DAY_END = 22 * 60;

export default function App() {
  const [dayOffset, setDayOffset] = useState(0);
  const [scheduled, setScheduled] = useState([]);
  const [savedItems, setSavedItems] = useState(STARTER_ITEMS);
  const [projects, setProjects] = useState([
    { id: 1, name: 'Spare room', completed: false, segments: [
      { id: 1, name: 'Sort items', done: true },
      { id: 2, name: 'Pack donations', done: false },
      { id: 3, name: 'Deep clean', done: false }
    ]}
  ]);

  const changeDay = (delta) => {
    const next = dayOffset + delta;
    if (next < -1 || next > 1) return;
    setDayOffset(next);
  };

  const addScheduled = (item) => {
    setScheduled([...scheduled, { ...item, id: Date.now(), dayOffset, done: false }]);
  };

  const updateScheduled = (id, updates) => {
    setScheduled(scheduled.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  const deleteScheduled = (id) => {
    setScheduled(scheduled.filter(s => s.id !== id));
  };

  const toggleDone = (id) => {
    setScheduled(scheduled.map(s => s.id === id ? { ...s, done: !s.done } : s));
  };

  const saveForLater = (item) => {
    if (!savedItems.some(s => s.name === item.name)) {
      setSavedItems([...savedItems, { name: item.name, type: item.type || 'chore', duration: item.duration }]);
    }
  };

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
        <Tab.Screen name="Home">
          {() => <HomeScreen scheduled={scheduled.filter(s => s.dayOffset === 0 && !s.done)} />}
        </Tab.Screen>
        <Tab.Screen name="Day">
          {() => (
            <DayScreen
              dayOffset={dayOffset}
              changeDay={changeDay}
              scheduled={scheduled.filter(s => s.dayOffset === dayOffset)}
              addScheduled={addScheduled}
              updateScheduled={updateScheduled}
              deleteScheduled={deleteScheduled}
              toggleDone={toggleDone}
              saveForLater={saveForLater}
              savedItems={savedItems}
            />
          )}
        </Tab.Screen>
        <Tab.Screen name="Projects">
          {() => <ProjectsScreen projects={projects} setProjects={setProjects} />}
        </Tab.Screen>
        <Tab.Screen name="Saved">
          {() => <SavedScreen savedItems={savedItems} />}
        </Tab.Screen>
      </Tab.Navigator>
    </NavigationContainer>
  );
}

function getDayLabel(offset) {
  if (offset === 0) return 'Today';
  if (offset === 1) return 'Tomorrow';
  return 'Yesterday';
}

function timeToMinutes(timeStr) {
  const match = timeStr.match(/(\d+):?(\d*)\s*(AM|PM)/i);
  if (!match) return 540;
  let h = parseInt(match[1]);
  const m = parseInt(match[2] || 0);
  const ampm = match[3].toUpperCase();
  if (ampm === 'PM' && h !== 12) h += 12;
  if (ampm === 'AM' && h === 12) h = 0;
  return h * 60 + m;
}

function minutesToTime(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${m.toString().padStart(2,'0')} ${ampm}`;
}

function HomeScreen({ scheduled }) {
  const sorted = [...scheduled].sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
  const now = new Date();
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Today</Text>
      <Text style={styles.subtitle}>{now.toLocaleDateString()} · {now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</Text>
      <Text style={styles.section}>Next up</Text>
      {sorted.slice(0, 3).map(item => (
        <View key={item.id} style={styles.card}>
          <Text style={styles.cardTitle}>{item.name}</Text>
          <Text style={styles.subtitle}>{item.time} · {item.duration} min</Text>
        </View>
      ))}
      {sorted.length === 0 && <Text style={styles.subtitle}>Nothing scheduled yet</Text>}
    </View>
  );
}

function DayScreen({ dayOffset, changeDay, scheduled, addScheduled, updateScheduled, deleteScheduled, toggleDone, saveForLater, savedItems }) {
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [time, setTime] = useState('9:00 AM');
  const [duration, setDuration] = useState('30');

  const sorted = [...scheduled].sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));

  const openEdit = (item) => {
    setEditingId(item.id);
    setName(item.name);
    setTime(item.time);
    setDuration(String(item.duration));
    setShowAdd(true);
  };

  const saveItem = () => {
    if (!name.trim()) return;
    const item = { name: name.trim(), time, duration: parseInt(duration) || 30, type: 'chore' };
    if (editingId) {
      updateScheduled(editingId, item);
    } else {
      addScheduled(item);
    }
    resetForm();
  };

  const resetForm = () => {
    setName('');
    setTime('9:00 AM');
    setDuration('30');
    setEditingId(null);
    setShowAdd(false);
  };

  const scheduleFromSaved = (item) => {
    setName(item.name);
    setDuration(String(item.duration));
    setTime('9:00 AM');
    setEditingId(null);
    setShowAdd(true);
  };

  const dayBlocks = [];
  let current = DAY_START;
  sorted.forEach(item => {
    const start = timeToMinutes(item.time);
    if (start > current) {
      dayBlocks.push({ type: 'open', start: current, end: start });
    }
    dayBlocks.push({ type: 'item', item, start, end: start + item.duration });
    current = Math.max(current, start + item.duration);
  });
  if (current < DAY_END) {
    dayBlocks.push({ type: 'open', start: current, end: DAY_END });
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => changeDay(-1)} style={styles.navBtn}>
          <Text style={styles.navBtnText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{getDayLabel(dayOffset)}</Text>
        <TouchableOpacity onPress={() => changeDay(1)} style={styles.navBtn}>
          <Text style={styles.navBtnText}>›</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.section}>Day</Text>
      {dayBlocks.map((block, i) => {
        if (block.type === 'open') {
          const height = Math.max(40, ((block.end - block.start) / 60) * 50);
          return (
            <View key={i} style={[styles.openBlock, { minHeight: height }]}>
              <Text style={styles.openText}>{minutesToTime(block.start)} – {minutesToTime(block.end)}</Text>
            </View>
          );
        }
        const item = block.item;
        const height = Math.max(60, (item.duration / 60) * 70);
        return (
          <View key={item.id} style={[styles.block, { minHeight: height }, styles[item.type] || styles.chore]}>
            <TouchableOpacity onPress={() => toggleDone(item.id)} style={styles.check}>
              <Text>{item.done ? '✓' : '○'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={{ flex: 1 }} onPress={() => openEdit(item)}>
              <Text style={[styles.cardTitle, item.done && styles.doneText]}>{item.name}</Text>
              <Text style={styles.subtitle}>{item.time} · {item.duration} min</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => deleteScheduled(item.id)} style={styles.deleteBtn}>
              <Text style={{ color: '#C97B7B' }}>✕</Text>
            </TouchableOpacity>
          </View>
        );
      })}

      <Text style={styles.section}>Quick add</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
        {savedItems.slice(0, 10).map((item, i) => (
          <TouchableOpacity key={i} style={styles.quickChip} onPress={() => scheduleFromSaved(item)}>
            <Text style={styles.chipText}>{item.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {!showAdd ? (
        <TouchableOpacity style={styles.button} onPress={() => { resetForm(); setShowAdd(true); }}>
          <Text style={styles.buttonText}>+ New</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.card}>
          <Text style={styles.section}>{editingId ? 'Edit item' : 'New item'}</Text>
          <TextInput style={styles.input} placeholder="Name" value={name} onChangeText={setName} />
          <TextInput style={styles.input} placeholder="Time (e.g. 9:00 AM)" value={time} onChangeText={setTime} />
          <TextInput style={styles.input} placeholder="Duration (min)" value={duration} onChangeText={setDuration} keyboardType="numeric" />
          <TouchableOpacity style={styles.button} onPress={saveItem}>
            <Text style={styles.buttonText}>{editingId ? 'Update' : 'Add to day'}</Text>
          </TouchableOpacity>
          {!editingId && (
            <TouchableOpacity style={[styles.button, { backgroundColor: '#E8F0E8' }]} onPress={() => { if (name.trim()) saveForLater({ name: name.trim(), type: 'chore', duration: parseInt(duration)||30 }); resetForm(); }}>
              <Text style={[styles.buttonText, { color: '#3A3330' }]}>Save for later</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={resetForm}>
            <Text style={styles.subtitle}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

function ProjectsScreen({ projects, setProjects }) {
  const addProject = () => {
    if (projects.length >= 3) {
      Alert.alert('Limit reached', 'You can have up to 3 active projects.');
      return;
    }
    setProjects([...projects, { id: Date.now(), name: 'New project', completed: false, segments: [] }]);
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

function SavedScreen({ savedItems }) {
  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Saved</Text>
      {savedItems.map((item, i) => (
        <View key={i} style={styles.card}>
          <Text style={styles.cardTitle}>{item.name}</Text>
          <Text style={styles.subtitle}>{item.duration} min · {item.type}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FDF8F3', padding: 20 },
  title: { fontSize: 28, fontWeight: '600', color: '#3A3330' },
  section: { fontSize: 16, fontWeight: '600', marginTop: 16, marginBottom: 8, color: '#3A3330' },
  subtitle: { color: '#6B5E58', marginBottom: 8 },
  card: { backgroundColor: '#FFFFFF', padding: 16, borderRadius: 16, marginBottom: 12 },
  cardTitle: { fontWeight: '600', fontSize: 16, marginBottom: 4 },
  block: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, marginBottom: 8 },
  openBlock: { backgroundColor: '#F5F0EB', borderRadius: 12, marginBottom: 8, justifyContent: 'center', paddingLeft: 16, borderWidth: 1, borderColor: '#E0D6CE', borderStyle: 'dashed' },
  openText: { color: '#6B5E58', fontSize: 13 },
  chore: { backgroundColor: '#E8F0E8' },
  downtime: { backgroundColor: '#F8E8E8' },
  errand: { backgroundColor: '#E8EEF8' },
  commitment: { backgroundColor: '#EDE8F5' },
  check: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  deleteBtn: { padding: 8 },
  doneText: { textDecorationLine: 'line-through', color: '#6B5E58' },
  button: { backgroundColor: '#F4C7C3', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  buttonText: { color: 'white', fontWeight: '600' },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  navBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' },
  navBtnText: { fontSize: 24, color: '#3A3330' },
  input: { backgroundColor: '#F5F0EB', padding: 12, borderRadius: 8, marginBottom: 8 },
  quickChip: { backgroundColor: 'white', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginRight: 8 },
  chipText: { fontSize: 13, color: '#3A3330' }
});
