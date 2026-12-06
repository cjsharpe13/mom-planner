// iPhone prototype: eight categories, pastel choices, on-device save
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Modal } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

const Tab = createBottomTabNavigator();

const COLOR_SCHEMES = [
  { name: 'Cream & Blush', bg: '#FDF8F3', button: '#E8B4B0', card: '#FFF9F5', open: '#F4D6D0', input: '#F8E8E0' },
  { name: 'Sage & Peach', bg: '#E8F5E9', button: '#F8C7B8', card: '#F4FBF6', open: '#FFE0D6', input: '#E0F0E4' },
  { name: 'Lavender & Cream', bg: '#F3EEF8', button: '#E0C8B0', card: '#FAF8FC', open: '#F0E6DC', input: '#EDE8F5' },
  { name: 'Peach & Sage', bg: '#FFF5F0', button: '#A8D5A2', card: '#FFF9F6', open: '#D4EDDA', input: '#FFF0E8' },
  { name: 'Powder Blue & Peach', bg: '#F0F7FF', button: '#F8C7B8', card: '#F7FBFF', open: '#FFE8E0', input: '#E8F2FC' },
  { name: 'Warm Linen & Rose', bg: '#F8F4F0', button: '#F4C7C3', card: '#FBF8F6', open: '#F8E0DC', input: '#F5EDE6' },
];

const PASTEL_COLORS = [
  '#E8F0E8', // sage
  '#F8E8E8', // blush
  '#E8EEF8', // periwinkle
  '#EDE8F5', // lavender
  '#F8F0E0', // cream
  '#F4C7C3', // rose
  '#F0E2D0', // sand
  '#D4EEEA', // seafoam
  '#E4DCF2', // lilac
  '#D5E6F5', // sky
];

const DEFAULT_CATEGORIES = [
  { id: 1, name: 'Chore', color: '#E8F0E8' },
  { id: 2, name: 'Downtime', color: '#F8E8E8' },
  { id: 3, name: 'Errand', color: '#E8EEF8' },
  { id: 4, name: 'Commitment', color: '#EDE8F5' },
  { id: 5, name: 'Faith', color: '#F8F0E0' },
  { id: 6, name: 'Project', color: '#F4C7C3' },
  { id: 7, name: 'Work', color: '#F0E2D0' },
  { id: 8, name: 'Health', color: '#D4EEEA' },
];

const OTHER_CATEGORY = { id: 0, name: 'Other', color: '#FFF9F5' };

const STARTER_ITEMS = [
  { id: 1, name: 'Laundry', categoryId: 1 },
  { id: 2, name: 'Tidy kitchen', categoryId: 1 },
  { id: 3, name: 'Prayer', categoryId: 5 },
  { id: 4, name: 'Bible study', categoryId: 5 },
  { id: 5, name: 'Grocery shopping', categoryId: 3 },
  { id: 6, name: 'Work shift', categoryId: 7 },
  { id: 7, name: 'Meal prep', categoryId: 1 },
  { id: 8, name: 'Family time', categoryId: 2 },
];

const REMINDER_OPTIONS = [
  { label: 'None', value: 'none' },
  { label: 'At start', value: 'start' },
  { label: '5 min before', value: '5' },
  { label: '15 min before', value: '15' },
];

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const RECUR_OPTIONS = ['none', 'daily', 'weekly', 'monthly', 'annually'];
const QUICK_DURATIONS = [15, 30, 45, 60, 90, 120];
const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
const AMPM = ['AM', 'PM'];

function dateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseDateKey(key) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key || '');
  if (!match) return null;
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

function mergeCategories(saved) {
  const kept = Array.isArray(saved)
    ? saved
        .filter(c => c && typeof c.id === 'number' && c.id !== 0 && typeof c.name === 'string' && c.name.trim())
        .map(c => ({
          id: c.id,
          name: c.name.trim(),
          color: PASTEL_COLORS.includes(c.color) ? c.color : (DEFAULT_CATEGORIES.find(d => d.id === c.id)?.color || PASTEL_COLORS[0]),
        }))
    : [];
  const present = new Set(kept.map(c => c.id));
  const missing = DEFAULT_CATEGORIES.filter(c => !present.has(c.id));
  const merged = [...kept, ...missing];
  return merged.length ? merged : DEFAULT_CATEGORIES;
}

function addDays(d, n) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

function startOfWeek(d) {
  const r = new Date(d);
  const day = r.getDay();
  r.setDate(r.getDate() - day);
  r.setHours(0, 0, 0, 0);
  return r;
}

function easterDate(year) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function buildHolidays() {
  const h = {
    '2026-01-01': "New Year's Day", '2026-01-19': "Martin Luther King Jr. Day",
    '2026-02-16': "Presidents' Day", '2026-05-25': "Memorial Day", '2026-06-19': "Juneteenth",
    '2026-07-03': "Independence Day (observed)", '2026-09-07': "Labor Day", '2026-10-12': "Columbus Day",
    '2026-11-11': "Veterans Day", '2026-11-26': "Thanksgiving", '2026-12-25': "Christmas",
    '2027-01-01': "New Year's Day", '2027-01-18': "Martin Luther King Jr. Day",
    '2027-02-15': "Presidents' Day", '2027-05-31': "Memorial Day", '2027-06-18': "Juneteenth (observed)",
    '2027-07-05': "Independence Day (observed)", '2027-09-06': "Labor Day", '2027-10-11': "Columbus Day",
    '2027-11-11': "Veterans Day", '2027-11-25': "Thanksgiving", '2027-12-24': "Christmas (observed)",
    '2027-12-31': "New Year's Day 2028 (observed)",
  };
  [2026, 2027, 2028].forEach(y => {
    const easter = easterDate(y);
    h[dateKey(easter)] = 'Easter';
    h[dateKey(addDays(easter, -2))] = 'Good Friday';
  });
  return h;
}

const US_HOLIDAYS = buildHolidays();
const STORAGE_KEY = 'mom-planner-v1';

function parseTime(timeStr) {
  const match = timeStr.match(/(\d+):?(\d*)\s*(AM|PM)/i);
  if (!match) return { hour: 9, minute: 0, ampm: 'AM' };
  return { hour: parseInt(match[1]), minute: parseInt(match[2] || 0), ampm: match[3].toUpperCase() };
}

function formatTime(hour, minute, ampm) {
  return `${hour}:${minute.toString().padStart(2,'0')} ${ampm}`;
}

function timeToMinutes(timeStr) {
  const { hour, minute, ampm } = parseTime(timeStr);
  let h = hour;
  if (ampm === 'PM' && h !== 12) h += 12;
  if (ampm === 'AM' && h === 12) h = 0;
  return h * 60 + minute;
}

function minutesToTime(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${m.toString().padStart(2,'0')} ${ampm}`;
}

function addMinutesToTime(timeStr, mins) {
  const total = timeToMinutes(timeStr) + mins;
  return minutesToTime(total);
}

export default function App() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [scheduled, setScheduled] = useState([]);
  const [savedItems, setSavedItems] = useState(STARTER_ITEMS);
  const [recurring, setRecurring] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [schemeIndex, setSchemeIndex] = useState(0);
  const [defaultDayStart, setDefaultDayStart] = useState('6:00 AM');
  const [defaultDayEnd, setDefaultDayEnd] = useState('10:00 PM');
  const [dayHours, setDayHours] = useState({});
  const [projects, setProjects] = useState([
    { id: 1, name: 'Spare room', targetDate: null, completed: false, completedAt: null, segments: [
      { id: 1, name: 'Sort items', done: true },
      { id: 2, name: 'Pack donations', done: false },
      { id: 3, name: 'Deep clean', done: false }
    ]}
  ]);
  const [todoItems, setTodoItems] = useState([
    { id: 1, name: 'Call pediatrician', done: false },
    { id: 2, name: 'Pick up form from school', done: false }
  ]);
  const [notes, setNotes] = useState([
    { id: 1, title: 'Grocery ideas', body: 'Milk, eggs, bread' }
  ]);
  const [unfinished, setUnfinished] = useState([]);
  const [alarms, setAlarms] = useState([]);
  const [openProjectId, setOpenProjectId] = useState(null);
  const [modal, setModal] = useState({ visible: false, title: '', message: '', onConfirm: null });
  const [prefill, setPrefill] = useState(null);
  const [returnToUnfinished, setReturnToUnfinished] = useState(false);
  const [activeTab, setActiveTab] = useState('Home');
  const [historyWeekOffset, setHistoryWeekOffset] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (cancelled) return;
        if (raw) {
          const data = JSON.parse(raw);
          if (Array.isArray(data.scheduled)) setScheduled(data.scheduled);
          if (Array.isArray(data.savedItems)) setSavedItems(data.savedItems);
          if (Array.isArray(data.recurring)) setRecurring(data.recurring);
          setCategories(mergeCategories(data.categories));
          if (Number.isInteger(data.schemeIndex) && data.schemeIndex >= 0 && data.schemeIndex < COLOR_SCHEMES.length) setSchemeIndex(data.schemeIndex);
          if (typeof data.defaultDayStart === 'string') setDefaultDayStart(data.defaultDayStart);
          if (typeof data.defaultDayEnd === 'string') setDefaultDayEnd(data.defaultDayEnd);
          if (data.dayHours && typeof data.dayHours === 'object') setDayHours(data.dayHours);
          if (Array.isArray(data.projects)) setProjects(data.projects);
          if (Array.isArray(data.todoItems)) setTodoItems(data.todoItems);
          if (Array.isArray(data.notes)) setNotes(data.notes);
          if (Array.isArray(data.alarms)) setAlarms(data.alarms);
        }
      } catch (e) {
        // Keep the starter day if the saved copy cannot be read.
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const payload = {
      scheduled, savedItems, recurring, categories, schemeIndex,
      defaultDayStart, defaultDayEnd, dayHours, projects, todoItems, notes, alarms,
    };
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(payload)).catch(() => {});
  }, [ready, scheduled, savedItems, recurring, categories, schemeIndex, defaultDayStart, defaultDayEnd, dayHours, projects, todoItems, notes, alarms]);

  const scheme = COLOR_SCHEMES[schemeIndex];
  const bgColor = scheme.bg;
  const buttonColor = scheme.button;
  const cardBg = scheme.card;
  const openBg = scheme.open;
  const inputBg = scheme.input;

  const showModal = (title, message, onConfirm) => setModal({ visible: true, title, message, onConfirm });
  const hideModal = () => setModal({ ...modal, visible: false });

  const todayKey = dateKey(new Date());
  const viewKey = dateKey(currentDate);

  useEffect(() => {
    const today = dateKey(new Date());
    const prevUnfinished = scheduled.filter(s => s.dateKey < today && !s.done);
    setUnfinished(prevUnfinished.map(s => ({
      id: s.id,
      name: s.name,
      duration: Math.max(15, timeToMinutes(s.endTime || s.time) - timeToMinutes(s.time)),
      categoryId: s.categoryId,
      originalId: s.id
    })));
  }, [scheduled]);

  const changeDay = (delta) => setCurrentDate(addDays(currentDate, delta));
  const goToday = () => setCurrentDate(new Date());

  const getDayBounds = (key) => {
    const override = dayHours[key];
    return {
      start: override?.start || defaultDayStart,
      end: override?.end || defaultDayEnd
    };
  };

  const setDayBounds = (key, start, end) => {
    setDayHours({ ...dayHours, [key]: { start, end } });
  };

  const addScheduled = (item) => setScheduled([...scheduled, { ...item, id: Date.now(), dateKey: item.dateKey || viewKey, done: false, important: false, reminder: item.reminder || 'none' }]);
  const updateScheduled = (id, updates) => setScheduled(scheduled.map(s => s.id === id ? { ...s, ...updates } : s));
  const deleteScheduled = (id) => setScheduled(scheduled.filter(s => s.id !== id));
  const toggleDone = (id) => {
    const item = scheduled.find(s => s.id === id);
    if (!item) return;
    const newDone = !item.done;
    setScheduled(scheduled.map(s => s.id === id ? { ...s, done: newDone } : s));
    if (item.todoId) {
      setTodoItems(todoItems.map(t => t.id === item.todoId ? { ...t, done: newDone } : t));
    }
  };

  const adjustDuration = (id, deltaMinutes) => {
    const item = scheduled.find(s => s.id === id);
    if (!item) return;
    const currentEnd = timeToMinutes(item.endTime || item.time);
    const newEnd = Math.max(timeToMinutes(item.time) + 15, currentEnd + deltaMinutes);
    updateScheduled(id, { endTime: minutesToTime(newEnd) });
  };

  const addSaved = (item) => setSavedItems([...savedItems, { ...item, id: Date.now() }]);
  const updateSaved = (id, updates) => setSavedItems(savedItems.map(s => s.id === id ? { ...s, ...updates } : s));
  const deleteSaved = (id) => setSavedItems(savedItems.filter(s => s.id !== id));

  const addRecurring = (item) => setRecurring([...recurring, { ...item, id: Date.now() }]);
  const updateRecurring = (id, updates) => setRecurring(recurring.map(r => r.id === id ? { ...r, ...updates } : r));
  const deleteRecurring = (id) => setRecurring(recurring.filter(r => r.id !== id));

  const updateCategory = (id, updates) => setCategories(categories.map(c => c.id === id ? { ...c, ...updates } : c));

  const updateProject = (id, updates) => setProjects(projects.map(p => p.id === id ? { ...p, ...updates } : p));
  const completeProject = (id) => {
    const now = Date.now();
    setProjects(projects.map(p => p.id === id ? { ...p, completed: true, completedAt: now } : p));
  };
  const pruneCompleted = () => {
    const threeMonthsAgo = Date.now() - 90 * 24 * 60 * 60 * 1000;
    let completed = projects.filter(p => p.completed).sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));
    completed = completed.filter(p => (p.completedAt || 0) > threeMonthsAgo).slice(0, 3);
    const active = projects.filter(p => !p.completed);
    setProjects([...active, ...completed]);
  };

  const addTodo = (name) => setTodoItems([...todoItems, { id: Date.now(), name, done: false }]);
  const updateTodo = (id, updates) => setTodoItems(todoItems.map(t => t.id === id ? { ...t, ...updates } : t));
  const deleteTodo = (id) => setTodoItems(todoItems.filter(t => t.id !== id));
  const toggleTodo = (id) => setTodoItems(todoItems.map(t => t.id === id ? { ...t, done: !t.done } : t));

  const addNote = (title, body) => {
    if (notes.length >= 10) return;
    setNotes([...notes, { id: Date.now(), title: title || 'Note', body }]);
  };
  const updateNote = (id, updates) => setNotes(notes.map(n => n.id === id ? { ...n, ...updates } : n));
  const deleteNote = (id) => setNotes(notes.filter(n => n.id !== id));

  const addTodoToProject = (todoName, projectId) => {
    const p = projects.find(pr => pr.id === projectId);
    if (!p) return;
    const openCount = (p.segments || []).filter(s => !s.done).length;
    if (openCount >= 8) return;
    const segments = [...(p.segments || []), { id: Date.now(), name: todoName, done: false }];
    updateProject(projectId, { segments });
  };

  const moveUnfinishedToTodo = (item) => {
    addTodo(item.name);
    setUnfinished(unfinished.filter(u => u.id !== item.id));
  };

  const addAlarm = (alarm) => setAlarms([...alarms, { ...alarm, id: Date.now() }]);
  const deleteAlarm = (id) => setAlarms(alarms.filter(a => a.id !== id));

  const dayScheduled = scheduled.filter(s => s.dateKey === viewKey);
  const homeScheduled = scheduled.filter(s => s.dateKey === todayKey && !s.done);

  const getCategory = (id) => id === 0 ? OTHER_CATEGORY : (categories.find(c => c.id === id) || OTHER_CATEGORY);

  if (!ready) {
    return (
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <View style={[styles.container, styles.loading, { backgroundColor: COLOR_SCHEMES[0].bg }]}>
          <Text style={styles.title}>Mom Planner</Text>
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
    <NavigationContainer>
      <StatusBar style="dark" />
      <Tab.Navigator 
        screenOptions={{
          tabBarActiveTintColor: '#3A3330',
          tabBarInactiveTintColor: '#6B5E58',
          tabBarActiveBackgroundColor: buttonColor,
          tabBarAllowFontScaling: false,
          tabBarLabelStyle: { fontSize: 10, marginHorizontal: 0 },
          tabBarItemStyle: { paddingHorizontal: 0, minWidth: 0 },
          headerStyle: { backgroundColor: bgColor },
          headerTitleStyle: { color: '#3A3330' }
        }}
        screenListeners={{
          state: (e) => {
            const route = e.data.state.routes[e.data.state.index];
            setActiveTab(route.name);
          }
        }}
      >
        <Tab.Screen name="Home">{() => <HomeScreen scheduled={homeScheduled} categories={categories} bgColor={bgColor} cardBg={cardBg} getDayBounds={getDayBounds} todayKey={todayKey} getCategory={getCategory} buttonColor={buttonColor} todoItems={todoItems} notes={notes} addTodo={addTodo} addScheduled={addScheduled} projects={projects.filter(p => !p.completed)} addTodoToProject={addTodoToProject} showModal={showModal} inputBg={inputBg} unfinished={unfinished} setUnfinished={setUnfinished} setPrefill={setPrefill} setReturnToUnfinished={setReturnToUnfinished} setCurrentDate={setCurrentDate} moveUnfinishedToTodo={moveUnfinishedToTodo} setActiveTab={setActiveTab} alarms={alarms} addAlarm={addAlarm} deleteAlarm={deleteAlarm} />}</Tab.Screen>
        <Tab.Screen name="Day">{() => (
          <DayScreen
            currentDate={currentDate}
            changeDay={changeDay}
            goToday={goToday}
            scheduled={dayScheduled}
            addScheduled={addScheduled}
            updateScheduled={updateScheduled}
            deleteScheduled={deleteScheduled}
            toggleDone={toggleDone}
            adjustDuration={adjustDuration}
            savedItems={savedItems}
            holidays={US_HOLIDAYS}
            recurring={recurring}
            addRecurring={addRecurring}
            categories={categories}
            getCategory={getCategory}
            bgColor={bgColor}
            cardBg={cardBg}
            openBg={openBg}
            inputBg={inputBg}
            buttonColor={buttonColor}
            dayBounds={getDayBounds(viewKey)}
            setDayBounds={(start, end) => setDayBounds(viewKey, start, end)}
            projects={projects.filter(p => !p.completed)}
            todoItems={todoItems}
            showModal={showModal}
            prefill={prefill}
            setPrefill={setPrefill}
            returnToUnfinished={returnToUnfinished}
            setReturnToUnfinished={setReturnToUnfinished}
            setUnfinished={setUnfinished}
            unfinished={unfinished}
            setActiveTab={setActiveTab}
          />
        )}</Tab.Screen>
        <Tab.Screen name="Calendar">{() => (
          <CalendarScreen
            currentDate={currentDate}
            setCurrentDate={setCurrentDate}
            scheduled={scheduled}
            holidays={US_HOLIDAYS}
            recurring={recurring}
            projects={projects}
            bgColor={bgColor}
            cardBg={cardBg}
            getCategory={getCategory}
            getDayBounds={getDayBounds}
            buttonColor={buttonColor}
          />
        )}</Tab.Screen>
        <Tab.Screen name="History">{() => (
          <HistoryScreen
            scheduled={scheduled}
            bgColor={bgColor}
            cardBg={cardBg}
            buttonColor={buttonColor}
            getCategory={getCategory}
            historyWeekOffset={historyWeekOffset}
            setHistoryWeekOffset={setHistoryWeekOffset}
            setCurrentDate={setCurrentDate}
            setActiveTab={setActiveTab}
          />
        )}</Tab.Screen>
        <Tab.Screen name="Projects">{() => (
          <ProjectsScreen
            projects={projects}
            setProjects={setProjects}
            updateProject={updateProject}
            completeProject={completeProject}
            pruneCompleted={pruneCompleted}
            bgColor={bgColor}
            cardBg={cardBg}
            buttonColor={buttonColor}
            addScheduled={addScheduled}
            currentDate={currentDate}
            setCurrentDate={setCurrentDate}
            openProjectId={openProjectId}
            setOpenProjectId={setOpenProjectId}
            todoItems={todoItems}
            notes={notes}
          />
        )}</Tab.Screen>
        <Tab.Screen name="Lists">{() => (
          <ListsScreen
            todoItems={todoItems}
            addTodo={addTodo}
            updateTodo={updateTodo}
            deleteTodo={deleteTodo}
            toggleTodo={toggleTodo}
            notes={notes}
            addNote={addNote}
            updateNote={updateNote}
            deleteNote={deleteNote}
            bgColor={bgColor}
            cardBg={cardBg}
            buttonColor={buttonColor}
            inputBg={inputBg}
            addScheduled={addScheduled}
            projects={projects.filter(p => !p.completed)}
            showModal={showModal}
            scheduled={scheduled}
            addTodoToProject={addTodoToProject}
          />
        )}</Tab.Screen>
        <Tab.Screen name="Saved">{() => (
          <SavedScreen
            savedItems={savedItems}
            addSaved={addSaved}
            updateSaved={updateSaved}
            deleteSaved={deleteSaved}
            recurring={recurring}
            addRecurring={addRecurring}
            updateRecurring={updateRecurring}
            deleteRecurring={deleteRecurring}
            categories={categories}
            getCategory={getCategory}
            bgColor={bgColor}
            cardBg={cardBg}
            buttonColor={buttonColor}
            inputBg={inputBg}
          />
        )}</Tab.Screen>
        <Tab.Screen name="Settings">{() => (
          <SettingsScreen
            categories={categories}
            updateCategory={updateCategory}
            schemeIndex={schemeIndex}
            setSchemeIndex={setSchemeIndex}
            defaultDayStart={defaultDayStart}
            defaultDayEnd={defaultDayEnd}
            setDefaultDayStart={setDefaultDayStart}
            setDefaultDayEnd={setDefaultDayEnd}
            bgColor={bgColor}
            cardBg={cardBg}
            buttonColor={buttonColor}
            inputBg={inputBg}
          />
        )}</Tab.Screen>
      </Tab.Navigator>

      <Modal visible={modal.visible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: cardBg }]}>
            <Text style={styles.modalTitle}>{modal.title}</Text>
            <Text style={styles.modalMessage}>{modal.message}</Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: inputBg }]} onPress={hideModal}>
                <Text>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: buttonColor }]} onPress={() => { hideModal(); modal.onConfirm && modal.onConfirm(); }}>
                <Text style={{ color: 'white', fontWeight: '600' }}>Override</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </NavigationContainer>
    </SafeAreaProvider>
  );
}

function Dropdown({ label, value, options, onSelect, inputBg, cardBg }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={label ? styles.field : styles.compactField}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TouchableOpacity style={[styles.dropdown, { backgroundColor: inputBg || '#F5EDE6' }]} onPress={() => setOpen(true)}>
        <Text numberOfLines={1}>{value ?? '—'}</Text>
        <Text>▼</Text>
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} onPress={() => setOpen(false)}>
          <View style={[styles.modalContent, { backgroundColor: cardBg || 'white' }]}>
            <ScrollView style={{ maxHeight: 300 }}>
              {options.map(opt => (
                <TouchableOpacity key={String(opt.value ?? opt)} style={styles.modalItem} onPress={() => { onSelect(opt); setOpen(false); }}>
                  <Text>{opt.label ?? opt}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

function HomeScreen({ scheduled, categories, bgColor, cardBg, getDayBounds, todayKey, getCategory, buttonColor, todoItems, notes, addTodo, addScheduled, projects, addTodoToProject, showModal, inputBg, unfinished, setUnfinished, setPrefill, setReturnToUnfinished, setCurrentDate, moveUnfinishedToTodo, setActiveTab, alarms, addAlarm, deleteAlarm }) {
  const [showAdd, setShowAdd] = useState(false);
  const [newTodo, setNewTodo] = useState('');
  const [schedulingTodoId, setSchedulingTodoId] = useState(null);
  const [schedDate, setSchedDate] = useState(new Date());
  const [schedHour, setSchedHour] = useState(9);
  const [schedMinute, setSchedMinute] = useState(0);
  const [schedAmpm, setSchedAmpm] = useState('AM');
  const [schedEndHour, setSchedEndHour] = useState(9);
  const [schedEndMinute, setSchedEndMinute] = useState(30);
  const [schedEndAmpm, setSchedEndAmpm] = useState('AM');
  const [attachToProject, setAttachToProject] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [showUnfinished, setShowUnfinished] = useState(unfinished.length > 0);
  const [showAlarmAdd, setShowAlarmAdd] = useState(false);
  const [alarmName, setAlarmName] = useState('');
  const [alarmHour, setAlarmHour] = useState(9);
  const [alarmMinute, setAlarmMinute] = useState(0);
  const [alarmAmpm, setAlarmAmpm] = useState('AM');

  const sorted = [...scheduled].sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
  const now = new Date();
  const bounds = getDayBounds(todayKey);
  const dayStartMin = timeToMinutes(bounds.start);
  const dayEndMin = timeToMinutes(bounds.end);

  const summary = {};
  let total = 0;
  scheduled.forEach(item => {
    const cat = getCategory(item.categoryId);
    const key = cat.name;
    const mins = Math.max(0, timeToMinutes(item.endTime || item.time) - timeToMinutes(item.time));
    summary[key] = (summary[key] || 0) + mins;
    total += mins;
  });
  const openMinutes = Math.max(0, (dayEndMin - dayStartMin) - total);
  const openTodos = todoItems.filter(t => !t.done).slice(0, 10);

  const checkOverlap = (startMin, endMin, dateKeyStr) => {
    return scheduled.some(item => {
      if (item.dateKey !== dateKeyStr) return false;
      const s = timeToMinutes(item.time);
      const e = Math.max(s, timeToMinutes(item.endTime || item.time));
      return startMin < e && endMin > s;
    });
  };

  const scheduleTodo = (todo) => {
    if (attachToProject && selectedProjectId) {
      addTodoToProject(todo.name, selectedProjectId);
      setSchedulingTodoId(null);
      setAttachToProject(false);
      return;
    }
    const time = formatTime(schedHour, schedMinute, schedAmpm);
    const endTime = formatTime(schedEndHour, schedEndMinute, schedEndAmpm);
    const startMin = timeToMinutes(time);
    const endMin = timeToMinutes(endTime);
    const dateKeyStr = dateKey(schedDate);
    if (endMin <= startMin) {
      showModal('Invalid times', 'End time must be after start time.', null);
      return;
    }
    const overlaps = checkOverlap(startMin, endMin, dateKeyStr);
    const doAdd = () => {
      addScheduled({ name: todo.name, time, endTime, categoryId: 0, todoId: todo.id, dateKey: dateKeyStr });
      setSchedulingTodoId(null);
    };
    if (overlaps) {
      showModal('Time overlap', 'This overlaps another item. Override and schedule anyway?', doAdd);
      return;
    }
    doAdd();
  };

  const startScheduleUnfinished = (item) => {
    setPrefill(item);
    setReturnToUnfinished(true);
    setCurrentDate(new Date());
    setActiveTab('Day');
  };

  const saveAlarm = () => {
    if (!alarmName.trim()) return;
    const time = formatTime(alarmHour, alarmMinute, alarmAmpm);
    addAlarm({ name: alarmName.trim(), time });
    setAlarmName('');
    setShowAlarmAdd(false);
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: bgColor }]} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Today</Text>
      <Text style={styles.subtitle}>{now.toLocaleDateString()} · {now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</Text>
      <View style={[styles.summaryCard, { backgroundColor: cardBg }]}>
        <Text style={styles.section}>Day summary</Text>
        {Object.entries(summary).map(([name, mins]) => (
          <Text key={name} style={styles.subtitle}>{name}: {(mins / 60).toFixed(1)}h</Text>
        ))}
        <Text style={styles.subtitle}>Open: {(openMinutes / 60).toFixed(1)}h</Text>
      </View>
      <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor, marginBottom: 16 }]} onPress={() => setActiveTab('History')}>
        <Text style={styles.buttonText}>Review previous days</Text>
      </TouchableOpacity>
      <Text style={styles.section}>Next up</Text>
      {sorted.slice(0, 3).map(item => (
        <View key={item.id} style={[styles.card, { backgroundColor: cardBg }]}>
          <Text style={styles.cardTitle}>{item.name} {item.important ? '★' : ''} {item.reminder && item.reminder !== 'none' ? '🔔' : ''}</Text>
          <Text style={styles.subtitle}>{item.time} – {item.endTime || item.time}</Text>
        </View>
      ))}
      {sorted.length === 0 && <Text style={styles.subtitle}>Nothing scheduled yet</Text>}

      {unfinished.length > 0 && (
        <View>
          <TouchableOpacity onPress={() => setShowUnfinished(!showUnfinished)}>
            <Text style={styles.section}>Unfinished from previous days ({unfinished.length}) {showUnfinished ? '▲' : '▼'}</Text>
          </TouchableOpacity>
          {showUnfinished && unfinished.map(item => (
            <View key={item.id} style={[styles.card, { backgroundColor: cardBg }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <Text style={styles.subtitle}>{item.duration || 30} min</Text>
              </View>
              <TouchableOpacity onPress={() => startScheduleUnfinished(item)} style={{ marginRight: 8 }}>
                <Text style={{ color: '#C97B7B' }}>Schedule</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => moveUnfinishedToTodo(item)}>
                <Text style={{ color: '#C97B7B' }}>To Do</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      <Text style={styles.section}>Alarms</Text>
      <Text style={styles.subtitle}>Saved on this phone. They do not ring yet.</Text>
      {alarms.map(a => (
        <View key={a.id} style={[styles.card, { backgroundColor: cardBg }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{a.name}</Text>
            <Text style={styles.subtitle}>{a.time}</Text>
          </View>
          <TouchableOpacity onPress={() => deleteAlarm(a.id)}><Text style={{ color: '#C97B7B' }}>Delete</Text></TouchableOpacity>
        </View>
      ))}
      {!showAlarmAdd ? (
        <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={() => setShowAlarmAdd(true)}>
          <Text style={styles.buttonText}>+ Add alarm</Text>
        </TouchableOpacity>
      ) : (
        <View style={[styles.formCard, { backgroundColor: cardBg }]}>
          <Text style={styles.label}>Name</Text>
          <TextInput style={[styles.input, { backgroundColor: inputBg }]} placeholder="Alarm name" value={alarmName} onChangeText={setAlarmName} />
          <Text style={styles.label}>Time</Text>
          <View style={styles.row}>
            <Dropdown value={String(alarmHour)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>setAlarmHour(o.value)} inputBg={inputBg} cardBg={cardBg} />
            <Dropdown value={String(alarmMinute).padStart(2,'0')} options={MINUTES.map(m=>({label:String(m).padStart(2,'0'),value:m}))} onSelect={o=>setAlarmMinute(o.value)} inputBg={inputBg} cardBg={cardBg} />
            <Dropdown value={alarmAmpm} options={AMPM.map(a=>({label:a,value:a}))} onSelect={o=>setAlarmAmpm(o.value)} inputBg={inputBg} cardBg={cardBg} />
          </View>
          <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={saveAlarm}><Text style={styles.buttonText}>Save alarm</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setShowAlarmAdd(false)}><Text style={styles.subtitle}>Cancel</Text></TouchableOpacity>
        </View>
      )}

      <Text style={styles.section}>To Do</Text>
      {openTodos.map(t => (
        <View key={t.id}>
          <View style={[styles.card, { backgroundColor: cardBg }]}>
            <Text style={[styles.cardTitle, { flex: 1 }]}>{t.name}</Text>
            <TouchableOpacity onPress={() => setSchedulingTodoId(schedulingTodoId === t.id ? null : t.id)}><Text style={{ color: '#C97B7B' }}>Schedule</Text></TouchableOpacity>
          </View>
          {schedulingTodoId === t.id && (
            <View style={[styles.formCard, { backgroundColor: cardBg }]}>
              <Text style={styles.label}>Schedule or attach</Text>
              <TouchableOpacity style={[styles.checkBox, { backgroundColor: inputBg }]} onPress={() => setAttachToProject(!attachToProject)}>
                <Text>{attachToProject ? '✓' : '○'} Attach to project (no schedule)</Text>
              </TouchableOpacity>
              {attachToProject ? (
                <Dropdown label="Project" value={projects.find(p => p.id === selectedProjectId)?.name || 'Choose'} options={projects.map(p => ({ label: p.name, value: p.id }))} onSelect={o => setSelectedProjectId(o.value)} inputBg={inputBg} cardBg={cardBg} />
              ) : (
                <>
                  <Text style={styles.label}>Date</Text>
                  <TextInput style={[styles.input, { backgroundColor: inputBg }]} value={dateKey(schedDate)} onChangeText={(txt) => { const d = parseDateKey(txt); if (d) setSchedDate(d); }} />
                  <Text style={styles.label}>Start</Text>
                  <View style={styles.row}>
                    <Dropdown value={String(schedHour)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>setSchedHour(o.value)} inputBg={inputBg} cardBg={cardBg} />
                    <Dropdown value={String(schedMinute).padStart(2,'0')} options={MINUTES.map(m=>({label:String(m).padStart(2,'0'),value:m}))} onSelect={o=>setSchedMinute(o.value)} inputBg={inputBg} cardBg={cardBg} />
                    <Dropdown value={schedAmpm} options={AMPM.map(a=>({label:a,value:a}))} onSelect={o=>setSchedAmpm(o.value)} inputBg={inputBg} cardBg={cardBg} />
                  </View>
                  <Text style={styles.label}>End</Text>
                  <View style={styles.row}>
                    <Dropdown value={String(schedEndHour)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>setSchedEndHour(o.value)} inputBg={inputBg} cardBg={cardBg} />
                    <Dropdown value={String(schedEndMinute).padStart(2,'0')} options={MINUTES.map(m=>({label:String(m).padStart(2,'0'),value:m}))} onSelect={o=>setSchedEndMinute(o.value)} inputBg={inputBg} cardBg={cardBg} />
                    <Dropdown value={schedEndAmpm} options={AMPM.map(a=>({label:a,value:a}))} onSelect={o=>setSchedEndAmpm(o.value)} inputBg={inputBg} cardBg={cardBg} />
                  </View>
                </>
              )}
              <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={() => scheduleTodo(t)}><Text style={styles.buttonText}>{attachToProject ? 'Add to project' : 'Add to calendar'}</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setSchedulingTodoId(null)}><Text style={styles.subtitle}>Cancel</Text></TouchableOpacity>
            </View>
          )}
        </View>
      ))}

      {!showAdd ? (
        <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={() => setShowAdd(true)}>
          <Text style={styles.buttonText}>+ Add To Do</Text>
        </TouchableOpacity>
      ) : (
        <View style={[styles.formCard, { backgroundColor: cardBg }]}>
          <TextInput style={[styles.input, { backgroundColor: inputBg }]} placeholder="New to-do" value={newTodo} onChangeText={setNewTodo} />
          <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={() => { if (newTodo.trim()) { addTodo(newTodo.trim()); setNewTodo(''); setShowAdd(false); } }}><Text style={styles.buttonText}>Add</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setShowAdd(false)}><Text style={styles.subtitle}>Cancel</Text></TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

function HistoryScreen({ scheduled, bgColor, cardBg, buttonColor, getCategory, historyWeekOffset, setHistoryWeekOffset, setCurrentDate, setActiveTab }) {
  const weekStart = addDays(startOfWeek(new Date()), historyWeekOffset * 7);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const getWeekSummary = (offset) => {
    const start = addDays(startOfWeek(new Date()), offset * 7);
    const end = addDays(start, 6);
    const weekItems = scheduled.filter(s => {
      const d = parseDateKey(s.dateKey);
      return d && d >= start && d <= end;
    });
    const byCategory = {};
    let total = 0;
    weekItems.forEach(item => {
      const mins = Math.max(0, timeToMinutes(item.endTime || item.time) - timeToMinutes(item.time));
      const cat = getCategory(item.categoryId).name;
      byCategory[cat] = (byCategory[cat] || 0) + mins;
      total += mins;
    });
    return { byCategory, Chore: byCategory.Chore || 0, Open: Math.max(0, 16 * 60 - total) };
  };

  const prev = getWeekSummary(historyWeekOffset - 1);
  const curr = getWeekSummary(historyWeekOffset);
  const next = getWeekSummary(historyWeekOffset + 1);

  const insights = [];
  if (curr.Chore > prev.Chore) insights.push('Chores are a bit heavier this week.');
  if (curr.Open > 120) insights.push('You have a good amount of open time this week.');
  if (insights.length === 0) insights.push('Looking steady so far.');

  return (
    <ScrollView style={[styles.container, { backgroundColor: bgColor }]} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => setHistoryWeekOffset(historyWeekOffset - 1)} style={styles.navBtn}><Text style={styles.navBtnText}>‹</Text></TouchableOpacity>
        <Text style={[styles.title, styles.headerTitle]} numberOfLines={2}>{weekStart.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – {addDays(weekStart, 6).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</Text>
        <TouchableOpacity onPress={() => setHistoryWeekOffset(historyWeekOffset + 1)} style={styles.navBtn}><Text style={styles.navBtnText}>›</Text></TouchableOpacity>
      </View>

      <View>
        {[{ title: 'Previous', summary: prev }, { title: 'Current', summary: curr }, { title: 'Next', summary: next }].map(col => {
          const entries = Object.entries(col.summary.byCategory).filter(([, mins]) => mins > 0);
          return (
            <View key={col.title} style={[styles.summaryCard, { backgroundColor: cardBg }]}>
              <Text style={styles.subtitle}>{col.title}</Text>
              {entries.length === 0
                ? <Text style={styles.subtitle}>Nothing scheduled</Text>
                : entries.map(([name, mins]) => <Text key={name} style={styles.subtitle}>{name} {(mins / 60).toFixed(1)}h</Text>)}
              <Text style={styles.subtitle}>Open {(col.summary.Open / 60).toFixed(1)}h</Text>
            </View>
          );
        })}
      </View>

      {days.map(d => {
        const key = dateKey(d);
        const dayItems = scheduled.filter(s => s.dateKey === key);
        const summary = {};
        let total = 0;
        dayItems.forEach(item => {
          const cat = getCategory(item.categoryId).name;
          const mins = Math.max(0, timeToMinutes(item.endTime || item.time) - timeToMinutes(item.time));
          summary[cat] = (summary[cat] || 0) + mins;
          total += mins;
        });
        return (
          <TouchableOpacity key={key} style={[styles.card, { backgroundColor: cardBg }]} onPress={() => { setCurrentDate(d); setActiveTab('Day'); }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</Text>
              <Text style={styles.subtitle}>{Object.entries(summary).map(([n, m]) => `${n} ${(m/60).toFixed(1)}h`).join(' · ') || 'Nothing scheduled'}</Text>
            </View>
            <Text>›</Text>
          </TouchableOpacity>
        );
      })}

      <View style={[styles.summaryCard, { backgroundColor: cardBg }]}>
        <Text style={styles.section}>Insights</Text>
        {insights.map((line, i) => <Text key={i} style={styles.subtitle}>{line}</Text>)}
      </View>
    </ScrollView>
  );
}

function DayScreen({ currentDate, changeDay, goToday, scheduled, addScheduled, updateScheduled, deleteScheduled, toggleDone, adjustDuration, savedItems, holidays, recurring, addRecurring, categories, getCategory, bgColor, cardBg, openBg, inputBg, buttonColor, dayBounds, setDayBounds, projects, todoItems, showModal, prefill, setPrefill, returnToUnfinished, setReturnToUnfinished, setUnfinished, unfinished, setActiveTab }) {
  const [showAdd, setShowAdd] = useState(!!prefill);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [startHour, setStartHour] = useState(9);
  const [startMinute, setStartMinute] = useState(0);
  const [startAmpm, setStartAmpm] = useState('AM');
  const [endHour, setEndHour] = useState(9);
  const [endMinute, setEndMinute] = useState(30);
  const [endAmpm, setEndAmpm] = useState('AM');
  const [categoryId, setCategoryId] = useState(0);
  const [important, setImportant] = useState(false);
  const [recur, setRecur] = useState('none');
  const [reminder, setReminder] = useState('none');
  const [showHours, setShowHours] = useState(false);
  const [quickDur, setQuickDur] = useState(null);
  const [showProjectAdd, setShowProjectAdd] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [selectedStepId, setSelectedStepId] = useState(null);
  const [showTodoAdd, setShowTodoAdd] = useState(false);
  const [selectedTodoId, setSelectedTodoId] = useState(null);
  const [durationMinutes, setDurationMinutes] = useState(30);

  useEffect(() => {
    if (prefill) {
      setShowAdd(true);
      setName(prefill.name);
      setCategoryId(prefill.categoryId || 0);
      setDurationMinutes(prefill.duration || 30);
      const dayItems = scheduled.filter(s => s.dateKey === dateKey(currentDate));
      const sorted = [...dayItems].sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
      let current = timeToMinutes(dayBounds.start);
      let suggestedStart = current;
      for (const item of sorted) {
        const s = timeToMinutes(item.time);
        if (s - current >= (prefill.duration || 30)) {
          suggestedStart = current;
          break;
        }
        current = Math.max(current, timeToMinutes(item.endTime || item.time));
      }
      if (current + (prefill.duration || 30) <= timeToMinutes(dayBounds.end)) {
        suggestedStart = current;
      }
      const startStr = minutesToTime(suggestedStart);
      const p = parseTime(startStr);
      setStartHour(p.hour);
      setStartMinute(p.minute);
      setStartAmpm(p.ampm);
      const endStr = addMinutesToTime(startStr, prefill.duration || 30);
      const e = parseTime(endStr);
      setEndHour(e.hour);
      setEndMinute(e.minute);
      setEndAmpm(e.ampm);
    }
  }, [prefill]);

  const updateEndFromStart = (h, m, a) => {
    const startStr = formatTime(h, m, a);
    const endStr = addMinutesToTime(startStr, durationMinutes);
    const e = parseTime(endStr);
    setEndHour(e.hour);
    setEndMinute(e.minute);
    setEndAmpm(e.ampm);
  };

  const key = dateKey(currentDate);
  const holiday = holidays[key];
  const dayStartMin = timeToMinutes(dayBounds.start);
  const dayEndMin = timeToMinutes(dayBounds.end);

  const dayRecurring = recurring.filter(r => {
    if (r.freq === 'annually') return r.month === currentDate.getMonth() + 1 && r.day === currentDate.getDate();
    if (r.freq === 'monthly') return r.day === currentDate.getDate();
    if (r.freq === 'weekly') return r.weekday === currentDate.getDay();
    if (r.freq === 'daily') return true;
    return false;
  });

  const sorted = [...scheduled].sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));

  const openEdit = (item) => {
    const s = parseTime(item.time);
    const e = parseTime(item.endTime || item.time);
    setEditingId(item.id);
    setName(item.name);
    setStartHour(s.hour); setStartMinute(s.minute); setStartAmpm(s.ampm);
    setEndHour(e.hour); setEndMinute(e.minute); setEndAmpm(e.ampm);
    setCategoryId(item.categoryId);
    setImportant(!!item.important);
    setRecur('none');
    setReminder(item.reminder || 'none');
    setShowAdd(true);
  };

  const applyQuick = (mins) => {
    setDurationMinutes(mins);
    const startStr = formatTime(startHour, startMinute, startAmpm);
    const endStr = addMinutesToTime(startStr, mins);
    const e = parseTime(endStr);
    setEndHour(e.hour); setEndMinute(e.minute); setEndAmpm(e.ampm);
    setQuickDur(mins);
  };

  const checkOverlap = (startMin, endMin, excludeId) => {
    return scheduled.some(item => {
      if (item.id === excludeId) return false;
      const s = timeToMinutes(item.time);
      const e = Math.max(s, timeToMinutes(item.endTime || item.time));
      return startMin < e && endMin > s;
    });
  };

  const saveItem = () => {
    if (!name.trim()) return;
    const time = formatTime(startHour, startMinute, startAmpm);
    const endTime = formatTime(endHour, endMinute, endAmpm);
    const startMin = timeToMinutes(time);
    const endMin = timeToMinutes(endTime);
    if (endMin <= startMin) {
      showModal('Invalid times', 'End time must be after start time.', null);
      return;
    }
    const overlaps = checkOverlap(startMin, endMin, editingId);
    if (overlaps) {
      showModal('Time overlap', 'This overlaps another item. Override and schedule anyway?', () => doSave(time, endTime));
      return;
    }
    doSave(time, endTime);
  };

  const doSave = (time, endTime) => {
    const item = { name: name.trim(), time, endTime, categoryId, important, reminder };
    if (editingId) updateScheduled(editingId, item);
    else addScheduled(item);
    if (prefill) {
      setUnfinished(unfinished.filter(u => u.id !== prefill.id));
      setPrefill(null);
      setReturnToUnfinished(false);
      setActiveTab('Home');
    }
    if (recur !== 'none' && !editingId) {
      addRecurring({ name: name.trim(), freq: recur, month: currentDate.getMonth() + 1, day: currentDate.getDate(), weekday: currentDate.getDay(), time, endTime, categoryId });
    }
    resetForm();
  };

  const cancelAdd = () => {
    if (prefill) {
      setPrefill(null);
      setReturnToUnfinished(false);
      setActiveTab('Home');
    }
    resetForm();
  };

  const resetForm = () => {
    setName(''); setStartHour(9); setStartMinute(0); setStartAmpm('AM');
    setEndHour(9); setEndMinute(30); setEndAmpm('AM');
    setCategoryId(0); setImportant(false); setRecur('none'); setReminder('none'); setQuickDur(null); setEditingId(null); setShowAdd(false);
  };

  const scheduleFromSaved = (item) => {
    setName(item.name); setCategoryId(item.categoryId); setEditingId(null); setRecur('none'); setReminder('none'); setShowAdd(true);
  };

  const quickAddProject = () => {
    if (!selectedProjectId || !selectedStepId) return;
    const project = projects.find(p => p.id === selectedProjectId);
    const step = project?.segments.find(s => s.id === selectedStepId);
    if (!project || !step) return;
    const time = formatTime(startHour, startMinute, startAmpm);
    const endTime = formatTime(endHour, endMinute, endAmpm);
    const startMin = timeToMinutes(time);
    const endMin = timeToMinutes(endTime);
    if (endMin <= startMin) {
      showModal('Invalid times', 'End time must be after start time.', null);
      return;
    }
    const overlaps = checkOverlap(startMin, endMin, null);
    const doAdd = () => {
      addScheduled({ name: `${project.name}: ${step.name}`, time, endTime, categoryId: 6, projectId: project.id, stepId: step.id, important, reminder });
      setShowProjectAdd(false);
      setSelectedProjectId(null);
      setSelectedStepId(null);
    };
    if (overlaps) {
      showModal('Time overlap', 'This overlaps another item. Override and schedule anyway?', doAdd);
      return;
    }
    doAdd();
  };

  const quickAddTodo = () => {
    if (!selectedTodoId) return;
    const todo = todoItems.find(t => t.id === selectedTodoId);
    if (!todo) return;
    const time = formatTime(startHour, startMinute, startAmpm);
    const endTime = formatTime(endHour, endMinute, endAmpm);
    const startMin = timeToMinutes(time);
    const endMin = timeToMinutes(endTime);
    if (endMin <= startMin) {
      showModal('Invalid times', 'End time must be after start time.', null);
      return;
    }
    const overlaps = checkOverlap(startMin, endMin, null);
    const doAdd = () => {
      addScheduled({ name: todo.name, time, endTime, categoryId: 0, todoId: todo.id, important, reminder });
      setShowTodoAdd(false);
      setSelectedTodoId(null);
    };
    if (overlaps) {
      showModal('Time overlap', 'This overlaps another item. Override and schedule anyway?', doAdd);
      return;
    }
    doAdd();
  };

  const dayBlocks = [];
  let current = dayStartMin;
  sorted.forEach(item => {
    const start = timeToMinutes(item.time);
    const end = Math.max(start, timeToMinutes(item.endTime || item.time));
    const displayEnd = end === start ? start + 15 : end;
    if (start > current) dayBlocks.push({ type: 'open', start: current, end: start });
    dayBlocks.push({ type: 'item', item, start, end: displayEnd });
    current = Math.max(current, displayEnd);
  });
  if (current < dayEndMin) dayBlocks.push({ type: 'open', start: current, end: dayEndMin });

  const catOptions = [{ label: 'Other', value: 0 }, ...categories.map(c => ({ label: c.name, value: c.id }))];

  const summary = {};
  let total = 0;
  sorted.forEach(item => {
    const cat = getCategory(item.categoryId);
    const mins = Math.max(0, timeToMinutes(item.endTime || item.time) - timeToMinutes(item.time));
    summary[cat.name] = (summary[cat.name] || 0) + mins;
    total += mins;
  });
  const openMinutes = Math.max(0, (dayEndMin - dayStartMin) - total);

  const selectedProject = projects.find(p => p.id === selectedProjectId);
  const openTodos = todoItems.filter(t => !t.done);

  return (
    <ScrollView style={[styles.container, { backgroundColor: bgColor }]} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => changeDay(-1)} style={styles.navBtn}><Text style={styles.navBtnText}>‹</Text></TouchableOpacity>
        <Text style={[styles.title, styles.headerTitle]} numberOfLines={2}>{currentDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</Text>
        <TouchableOpacity onPress={() => changeDay(1)} style={styles.navBtn}><Text style={styles.navBtnText}>›</Text></TouchableOpacity>
      </View>
      <TouchableOpacity style={styles.todayBtn} onPress={goToday}><Text style={styles.todayText}>Today</Text></TouchableOpacity>

      {returnToUnfinished && (
        <TouchableOpacity onPress={cancelAdd} style={{ marginBottom: 8 }}>
          <Text style={{ color: '#C97B7B' }}>‹ Back to unfinished list</Text>
        </TouchableOpacity>
      )}

      <View style={[styles.summaryCard, { backgroundColor: cardBg }]}>
        <Text style={styles.section}>Summary</Text>
        {Object.entries(summary).map(([name, mins]) => (
          <Text key={name} style={styles.subtitle}>{name}: {(mins / 60).toFixed(1)}h</Text>
        ))}
        <Text style={styles.subtitle}>Open: {(openMinutes / 60).toFixed(1)}h</Text>
      </View>

      <TouchableOpacity onPress={() => setShowHours(!showHours)}>
        <Text style={styles.subtitle}>Day hours: {dayBounds.start} – {dayBounds.end} {showHours ? '▲' : '▼'}</Text>
      </TouchableOpacity>
      {showHours && (
        <View style={[styles.formCard, { backgroundColor: cardBg }]}>
          <Text style={styles.label}>Start</Text>
          <TimePicker value={dayBounds.start} onChange={(t) => setDayBounds(t, dayBounds.end)} inputBg={inputBg} cardBg={cardBg} />
          <Text style={styles.label}>End</Text>
          <TimePicker value={dayBounds.end} onChange={(t) => setDayBounds(dayBounds.start, t)} inputBg={inputBg} cardBg={cardBg} />
        </View>
      )}

      {holiday && <View style={styles.holidayBanner}><Text style={styles.holidayText}>🎉 {holiday}</Text></View>}
      {dayRecurring.map(r => <View key={r.id} style={styles.holidayBanner}><Text style={styles.holidayText}>↻ {r.name}</Text></View>)}

      {dayBlocks.map((block, i) => {
        if (block.type === 'open') {
          const height = Math.min(96, Math.max(44, ((block.end - block.start) / 60) * 28));
          return <View key={i} style={[styles.openBlock, { minHeight: height, backgroundColor: openBg }]}><Text style={styles.openText}>Open · {minutesToTime(block.start)} – {minutesToTime(block.end)}</Text></View>;
        }
        const item = block.item;
        const cat = getCategory(item.categoryId);
        const height = Math.max(50, ((block.end - block.start) / 60) * 70);
        return (
          <View key={item.id} style={[styles.block, styles.blockStack, { minHeight: height, backgroundColor: cat.color }]}>
            <View style={styles.blockMain}>
              <TouchableOpacity onPress={() => toggleDone(item.id)} style={styles.check}><Text>{item.done ? '✓' : '○'}</Text></TouchableOpacity>
              <TouchableOpacity style={{ flex: 1 }} onPress={() => openEdit(item)}>
                <Text style={[styles.cardTitle, item.done && styles.doneText]}>{item.name} {item.important ? '★' : ''} {item.reminder && item.reminder !== 'none' ? '🔔' : ''}</Text>
                <Text style={styles.subtitle}>{item.time} – {item.endTime || item.time}</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.blockActions}>
              <TouchableOpacity onPress={() => adjustDuration(item.id, -15)} style={styles.adjustBtn}><Text style={{ color: '#C97B7B' }}>–15</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => adjustDuration(item.id, 15)} style={styles.adjustBtn}><Text style={{ color: '#C97B7B' }}>+15</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => deleteScheduled(item.id)} style={styles.deleteBtn}><Text style={{ color: '#C97B7B' }}>Delete</Text></TouchableOpacity>
            </View>
          </View>
        );
      })}

      <Text style={styles.section}>Quick add</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
        {savedItems.slice(0, 10).map(item => (
          <TouchableOpacity key={item.id} style={styles.quickChip} onPress={() => scheduleFromSaved(item)}>
            <Text style={styles.chipText}>{item.name}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity style={styles.quickChip} onPress={() => setShowProjectAdd(true)}>
          <Text style={styles.chipText}>Projects</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.quickChip} onPress={() => setShowTodoAdd(true)}>
          <Text style={styles.chipText}>To Do</Text>
        </TouchableOpacity>
      </ScrollView>

      {showTodoAdd && (
        <View style={[styles.formCard, { backgroundColor: cardBg }]}>
          <Text style={styles.section}>Add from To Do</Text>
          <Dropdown label="Item" value={openTodos.find(t => t.id === selectedTodoId)?.name || 'Choose'} options={openTodos.map(t => ({ label: t.name, value: t.id }))} onSelect={o => setSelectedTodoId(o.value)} inputBg={inputBg} cardBg={cardBg} />
          <Text style={styles.label}>Start</Text>
          <View style={styles.row}>
            <Dropdown value={String(startHour)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>setStartHour(o.value)} inputBg={inputBg} cardBg={cardBg} />
            <Dropdown value={String(startMinute).padStart(2,'0')} options={MINUTES.map(m=>({label:String(m).padStart(2,'0'),value:m}))} onSelect={o=>setStartMinute(o.value)} inputBg={inputBg} cardBg={cardBg} />
            <Dropdown value={startAmpm} options={AMPM.map(a=>({label:a,value:a}))} onSelect={o=>setStartAmpm(o.value)} inputBg={inputBg} cardBg={cardBg} />
          </View>
          <Text style={styles.label}>End</Text>
          <View style={styles.row}>
            <Dropdown value={String(endHour)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>setEndHour(o.value)} inputBg={inputBg} cardBg={cardBg} />
            <Dropdown value={String(endMinute).padStart(2,'0')} options={MINUTES.map(m=>({label:String(m).padStart(2,'0'),value:m}))} onSelect={o=>setEndMinute(o.value)} inputBg={inputBg} cardBg={cardBg} />
            <Dropdown value={endAmpm} options={AMPM.map(a=>({label:a,value:a}))} onSelect={o=>setEndAmpm(o.value)} inputBg={inputBg} cardBg={cardBg} />
          </View>
          <Dropdown label="Reminder" value={REMINDER_OPTIONS.find(o => o.value === reminder)?.label || 'None'} options={REMINDER_OPTIONS} onSelect={o => setReminder(o.value)} inputBg={inputBg} cardBg={cardBg} />
          <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={quickAddTodo}><Text style={styles.buttonText}>Add to day</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setShowTodoAdd(false)}><Text style={styles.subtitle}>Cancel</Text></TouchableOpacity>
        </View>
      )}

      {showProjectAdd && (
        <View style={[styles.formCard, { backgroundColor: cardBg }]}>
          <Text style={styles.section}>Add from project</Text>
          <Dropdown label="Project" value={selectedProject?.name || 'Choose'} options={projects.map(p => ({ label: p.name, value: p.id }))} onSelect={o => { setSelectedProjectId(o.value); setSelectedStepId(null); }} inputBg={inputBg} cardBg={cardBg} />
          {selectedProject && (
            <Dropdown label="Step" value={selectedProject.segments.find(s => s.id === selectedStepId)?.name || 'Choose'} options={selectedProject.segments.filter(s => !s.done).map(s => ({ label: s.name, value: s.id }))} onSelect={o => setSelectedStepId(o.value)} inputBg={inputBg} cardBg={cardBg} />
          )}
          <Text style={styles.label}>Start</Text>
          <View style={styles.row}>
            <Dropdown value={String(startHour)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>setStartHour(o.value)} inputBg={inputBg} cardBg={cardBg} />
            <Dropdown value={String(startMinute).padStart(2,'0')} options={MINUTES.map(m=>({label:String(m).padStart(2,'0'),value:m}))} onSelect={o=>setStartMinute(o.value)} inputBg={inputBg} cardBg={cardBg} />
            <Dropdown value={startAmpm} options={AMPM.map(a=>({label:a,value:a}))} onSelect={o=>setStartAmpm(o.value)} inputBg={inputBg} cardBg={cardBg} />
          </View>
          <Text style={styles.label}>End</Text>
          <View style={styles.row}>
            <Dropdown value={String(endHour)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>setEndHour(o.value)} inputBg={inputBg} cardBg={cardBg} />
            <Dropdown value={String(endMinute).padStart(2,'0')} options={MINUTES.map(m=>({label:String(m).padStart(2,'0'),value:m}))} onSelect={o=>setEndMinute(o.value)} inputBg={inputBg} cardBg={cardBg} />
            <Dropdown value={endAmpm} options={AMPM.map(a=>({label:a,value:a}))} onSelect={o=>setEndAmpm(o.value)} inputBg={inputBg} cardBg={cardBg} />
          </View>
          <View style={styles.row}>
            <TouchableOpacity style={[styles.checkBox, { backgroundColor: inputBg }]} onPress={() => setImportant(!important)}>
              <Text>{important ? '★' : '○'} Overview</Text>
            </TouchableOpacity>
          </View>
          <Dropdown label="Reminder" value={REMINDER_OPTIONS.find(o => o.value === reminder)?.label || 'None'} options={REMINDER_OPTIONS} onSelect={o => setReminder(o.value)} inputBg={inputBg} cardBg={cardBg} />
          <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={quickAddProject}><Text style={styles.buttonText}>Add to day</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setShowProjectAdd(false)}><Text style={styles.subtitle}>Cancel</Text></TouchableOpacity>
        </View>
      )}

      {!showAdd ? (
        <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={() => { resetForm(); setShowAdd(true); }}>
          <Text style={styles.buttonText}>+ New</Text>
        </TouchableOpacity>
      ) : (
        <View style={[styles.formCard, { backgroundColor: cardBg }]}>
          <Text style={styles.section}>{editingId ? 'Edit item' : 'New item'}</Text>
          <Text style={styles.label}>Name</Text>
          <TextInput style={[styles.input, { backgroundColor: inputBg }]} placeholder="Name" value={name} onChangeText={setName} />

          <Text style={styles.label}>Start</Text>
          <View style={styles.row}>
            <Dropdown value={String(startHour)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>{ setStartHour(o.value); updateEndFromStart(o.value, startMinute, startAmpm); }} inputBg={inputBg} cardBg={cardBg} />
            <Dropdown value={String(startMinute).padStart(2,'0')} options={MINUTES.map(m=>({label:String(m).padStart(2,'0'),value:m}))} onSelect={o=>{ setStartMinute(o.value); updateEndFromStart(startHour, o.value, startAmpm); }} inputBg={inputBg} cardBg={cardBg} />
            <Dropdown value={startAmpm} options={AMPM.map(a=>({label:a,value:a}))} onSelect={o=>{ setStartAmpm(o.value); updateEndFromStart(startHour, startMinute, o.value); }} inputBg={inputBg} cardBg={cardBg} />
          </View>

          <Dropdown label="Quick duration" value={quickDur ? `${quickDur} min` : 'None'} options={[{label:'None',value:null}, ...QUICK_DURATIONS.map(m=>({label:`${m} min`,value:m}))]} onSelect={o=>{ if(o.value) applyQuick(o.value); else setQuickDur(null); }} inputBg={inputBg} cardBg={cardBg} />

          <Text style={styles.label}>End</Text>
          <View style={styles.row}>
            <Dropdown value={String(endHour)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>setEndHour(o.value)} inputBg={inputBg} cardBg={cardBg} />
            <Dropdown value={String(endMinute).padStart(2,'0')} options={MINUTES.map(m=>({label:String(m).padStart(2,'0'),value:m}))} onSelect={o=>setEndMinute(o.value)} inputBg={inputBg} cardBg={cardBg} />
            <Dropdown value={endAmpm} options={AMPM.map(a=>({label:a,value:a}))} onSelect={o=>setEndAmpm(o.value)} inputBg={inputBg} cardBg={cardBg} />
          </View>

          <View style={styles.row}>
            <Dropdown label="Category" value={getCategory(categoryId).name} options={catOptions} onSelect={o=>setCategoryId(o.value)} inputBg={inputBg} cardBg={cardBg} />
          </View>
          <View style={styles.row}>
            <TouchableOpacity style={[styles.checkBox, { backgroundColor: inputBg }]} onPress={() => setImportant(!important)}>
              <Text>{important ? '★' : '○'} Overview</Text>
            </TouchableOpacity>
            {!editingId && <Dropdown label="Recurring" value={recur} options={RECUR_OPTIONS.map(o=>({label:o,value:o}))} onSelect={o=>setRecur(o.value)} inputBg={inputBg} cardBg={cardBg} />}
          </View>
          <Dropdown label="Reminder" value={REMINDER_OPTIONS.find(o => o.value === reminder)?.label || 'None'} options={REMINDER_OPTIONS} onSelect={o => setReminder(o.value)} inputBg={inputBg} cardBg={cardBg} />

          <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={saveItem}><Text style={styles.buttonText}>{editingId ? 'Update' : 'Add to day'}</Text></TouchableOpacity>
          <TouchableOpacity onPress={cancelAdd}><Text style={styles.subtitle}>Cancel</Text></TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

function TimePicker({ value, onChange, inputBg, cardBg }) {
  const t = parseTime(value);
  const [hour, setHour] = useState(t.hour);
  const [minute, setMinute] = useState(t.minute);
  const [ampm, setAmpm] = useState(t.ampm);

  const update = (h, m, a) => {
    setHour(h); setMinute(m); setAmpm(a);
    onChange(formatTime(h, m, a));
  };

  return (
    <View style={styles.row}>
      <Dropdown value={String(hour)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>update(o.value, minute, ampm)} inputBg={inputBg} cardBg={cardBg} />
      <Dropdown value={String(minute).padStart(2,'0')} options={MINUTES.map(m=>({label:String(m).padStart(2,'0'),value:m}))} onSelect={o=>update(hour, o.value, ampm)} inputBg={inputBg} cardBg={cardBg} />
      <Dropdown value={ampm} options={AMPM.map(a=>({label:a,value:a}))} onSelect={o=>update(hour, minute, o.value)} inputBg={inputBg} cardBg={cardBg} />
    </View>
  );
}

function CalendarScreen({ currentDate, setCurrentDate, scheduled, holidays, recurring, projects, bgColor, cardBg, getCategory, getDayBounds, buttonColor }) {
  const [viewMonth, setViewMonth] = useState(new Date(currentDate.getFullYear(), currentDate.getMonth(), 1));
  const [showJump, setShowJump] = useState(false);
  const [jumpYear, setJumpYear] = useState(String(currentDate.getFullYear()));
  const [jumpMonth, setJumpMonth] = useState(currentDate.getMonth());

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const hasItems = (day) => {
    const k = dateKey(new Date(year, month, day));
    return scheduled.some(s => s.dateKey === k) || holidays[k] || projects.some(p => p.targetDate === k);
  };

  const hasImportant = (day) => {
    const k = dateKey(new Date(year, month, day));
    return scheduled.some(s => s.dateKey === k && s.important);
  };

  const isSelected = (day) => day && currentDate.getFullYear() === year && currentDate.getMonth() === month && currentDate.getDate() === day;
  const isToday = (day) => {
    const t = new Date();
    return day && t.getFullYear() === year && t.getMonth() === month && t.getDate() === day;
  };

  const jumpTo = () => {
    const y = parseInt(jumpYear) || year;
    setViewMonth(new Date(y, jumpMonth, 1));
    setShowJump(false);
  };

  const viewKey = dateKey(currentDate);
  const dayItems = scheduled.filter(s => s.dateKey === viewKey);
  const bounds = getDayBounds(viewKey);
  const dayStartMin = timeToMinutes(bounds.start);
  const dayEndMin = timeToMinutes(bounds.end);
  const summary = {};
  let total = 0;
  dayItems.forEach(item => {
    const cat = getCategory(item.categoryId);
    const mins = Math.max(0, timeToMinutes(item.endTime || item.time) - timeToMinutes(item.time));
    summary[cat.name] = (summary[cat.name] || 0) + mins;
    total += mins;
  });
  const openMinutes = Math.max(0, (dayEndMin - dayStartMin) - total);

  return (
    <ScrollView style={[styles.container, { backgroundColor: bgColor }]} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => setViewMonth(new Date(year, month - 1, 1))} style={styles.navBtn}><Text style={styles.navBtnText}>‹</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => setShowJump(!showJump)}>
          <Text style={[styles.title, styles.headerTitle]} numberOfLines={2}>{viewMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setViewMonth(new Date(year, month + 1, 1))} style={styles.navBtn}><Text style={styles.navBtnText}>›</Text></TouchableOpacity>
      </View>
      <TouchableOpacity style={styles.todayBtn} onPress={() => { const t = new Date(); setViewMonth(new Date(t.getFullYear(), t.getMonth(), 1)); setCurrentDate(t); }}>
        <Text style={styles.todayText}>Today</Text>
      </TouchableOpacity>
      {showJump && (
        <View style={[styles.formCard, { backgroundColor: cardBg }]}>
          <Text style={styles.label}>Year</Text>
          <TextInput style={styles.input} value={jumpYear} onChangeText={setJumpYear} keyboardType="numeric" />
          <Dropdown label="Month" value={MONTHS[jumpMonth]} options={MONTHS.map((m,i)=>({label:m,value:i}))} onSelect={o=>setJumpMonth(o.value)} cardBg={cardBg} />
          <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={jumpTo}><Text style={styles.buttonText}>Go</Text></TouchableOpacity>
        </View>
      )}
      <View style={styles.calendarGrid}>
        {['Su','Mo','Tu','We','Th','Fr','Sa'].map(d => <Text key={d} style={styles.calHeader}>{d}</Text>)}
        {cells.map((day, i) => (
          <TouchableOpacity key={`day-${i}`} style={[styles.calCell, isSelected(day) && styles.selectedDay, isToday(day) && !isSelected(day) && styles.todayDay]} onPress={() => day && setCurrentDate(new Date(year, month, day))}>
            <Text style={styles.calDay}>{day || ''}</Text>
            {day && hasItems(day) && <View style={styles.dot} />}
            {day && hasImportant(day) && <Text style={styles.importantIcon}>★</Text>}
          </TouchableOpacity>
        ))}
      </View>

      <View style={[styles.summaryCard, { backgroundColor: cardBg }]}>
        <Text style={styles.section}>Selected day summary</Text>
        {Object.entries(summary).map(([name, mins]) => (
          <Text key={name} style={styles.subtitle}>{name}: {(mins / 60).toFixed(1)}h</Text>
        ))}
        <Text style={styles.subtitle}>Open: {(openMinutes / 60).toFixed(1)}h</Text>
      </View>

      <Text style={styles.subtitle}>Tap a day to open it. ★ marks important items. Tap the month name to jump.</Text>
    </ScrollView>
  );
}

function ProjectsScreen({ projects, setProjects, updateProject, completeProject, pruneCompleted, bgColor, cardBg, buttonColor, addScheduled, currentDate, setCurrentDate, openProjectId, setOpenProjectId, todoItems, notes }) {
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [targetDate, setTargetDate] = useState(null);
  const [newStep, setNewStep] = useState('');
  const [schedulingStepId, setSchedulingStepId] = useState(null);
  const [schedHour, setSchedHour] = useState(9);
  const [schedMinute, setSchedMinute] = useState(0);
  const [schedAmpm, setSchedAmpm] = useState('AM');
  const [schedEndHour, setSchedEndHour] = useState(10);
  const [schedEndMinute, setSchedEndMinute] = useState(0);
  const [schedEndAmpm, setSchedEndAmpm] = useState('AM');
  const [schedDate, setSchedDate] = useState(currentDate);

  React.useEffect(() => { pruneCompleted(); }, []);

  const activeProjects = projects.filter(p => !p.completed);
  const completedProjects = projects.filter(p => p.completed).sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0)).slice(0, 3);

  const addProject = () => {
    if (activeProjects.length >= 3) return;
    setProjects([...projects, { id: Date.now(), name: 'New project', targetDate: null, completed: false, completedAt: null, segments: [] }]);
  };

  const openEdit = (p) => {
    setEditingId(p.id); setName(p.name); setTargetDate(p.targetDate);
  };

  const saveProject = () => {
    if (!name.trim()) return;
    updateProject(editingId, { name: name.trim(), targetDate });
    setEditingId(null);
  };

  const addStep = (projectId) => {
    if (!newStep.trim()) return;
    const p = projects.find(pr => pr.id === projectId);
    const openCount = (p.segments || []).filter(s => !s.done).length;
    if (openCount >= 8) return;
    const segments = [...(p.segments || []), { id: Date.now(), name: newStep.trim(), done: false }];
    updateProject(projectId, { segments });
    setNewStep('');
  };

  const toggleStep = (projectId, stepId) => {
    const p = projects.find(pr => pr.id === projectId);
    const segments = p.segments.map(s => s.id === stepId ? { ...s, done: !s.done } : s);
    updateProject(projectId, { segments });
  };

  const scheduleStep = (project, step) => {
    const time = formatTime(schedHour, schedMinute, schedAmpm);
    const endTime = formatTime(schedEndHour, schedEndMinute, schedEndAmpm);
    const dateKeyStr = dateKey(schedDate);
    addScheduled({ name: `${project.name}: ${step.name}`, time, endTime, categoryId: 6, projectId: project.id, stepId: step.id, dateKey: dateKeyStr });
    setSchedulingStepId(null);
    setCurrentDate(schedDate);
  };

  if (openProjectId) {
    const project = projects.find(p => p.id === openProjectId);
    if (!project) return null;
    const openSteps = (project.segments || []).filter(s => !s.done);
    const doneSteps = (project.segments || []).filter(s => s.done);
    return (
      <ScrollView style={[styles.container, { backgroundColor: bgColor }]} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => setOpenProjectId(null)}><Text style={styles.subtitle}>‹ Back to projects</Text></TouchableOpacity>
        <Text style={styles.title}>{project.name} {project.completed ? '(Complete)' : ''}</Text>
        {project.targetDate && <Text style={styles.subtitle}>Target: {project.targetDate}</Text>}

        {!project.completed && openSteps.map(s => (
          <View key={s.id} style={[styles.card, { backgroundColor: cardBg }]}>
            <TouchableOpacity onPress={() => toggleStep(project.id, s.id)} style={styles.check}><Text>○</Text></TouchableOpacity>
            <Text style={{ flex: 1 }}>{s.name}</Text>
            <TouchableOpacity onPress={() => setSchedulingStepId(schedulingStepId === s.id ? null : s.id)}>
              <Text style={{ color: '#C97B7B' }}>Schedule</Text>
            </TouchableOpacity>
          </View>
        ))}

        {schedulingStepId && (
          <View style={[styles.formCard, { backgroundColor: cardBg }]}>
            <Text style={styles.label}>Schedule this step</Text>
            <Text style={styles.label}>Date</Text>
            <TextInput style={styles.input} value={dateKey(schedDate)} onChangeText={(t) => { const d = parseDateKey(t); if (d) setSchedDate(d); }} />
            <Text style={styles.label}>Start</Text>
            <View style={styles.row}>
              <Dropdown value={String(schedHour)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>setSchedHour(o.value)} cardBg={cardBg} />
              <Dropdown value={String(schedMinute).padStart(2,'0')} options={MINUTES.map(m=>({label:String(m).padStart(2,'0'),value:m}))} onSelect={o=>setSchedMinute(o.value)} cardBg={cardBg} />
              <Dropdown value={schedAmpm} options={AMPM.map(a=>({label:a,value:a}))} onSelect={o=>setSchedAmpm(o.value)} cardBg={cardBg} />
            </View>
            <Text style={styles.label}>End</Text>
            <View style={styles.row}>
              <Dropdown value={String(schedEndHour)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>setSchedEndHour(o.value)} cardBg={cardBg} />
              <Dropdown value={String(schedEndMinute).padStart(2,'0')} options={MINUTES.map(m=>({label:String(m).padStart(2,'0'),value:m}))} onSelect={o=>setSchedEndMinute(o.value)} cardBg={cardBg} />
              <Dropdown value={schedEndAmpm} options={AMPM.map(a=>({label:a,value:a}))} onSelect={o=>setSchedEndAmpm(o.value)} cardBg={cardBg} />
            </View>
            <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={() => scheduleStep(project, openSteps.find(s => s.id === schedulingStepId))}><Text style={styles.buttonText}>Add to calendar</Text></TouchableOpacity>
          </View>
        )}

        {doneSteps.length > 0 && (
          <View>
            <Text style={styles.subtitle}>{doneSteps.length} completed</Text>
            {doneSteps.map(s => (
              <TouchableOpacity key={s.id} style={[styles.card, { backgroundColor: cardBg, opacity: 0.6 }]} onLongPress={() => toggleStep(project.id, s.id)}>
                <Text style={styles.doneText}>{s.name} (long-press to reopen)</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {!project.completed && openSteps.length < 8 && (
          <View style={styles.row}>
            <TextInput style={[styles.input, { flex: 1 }]} placeholder="New step" value={newStep} onChangeText={setNewStep} />
            <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={() => addStep(project.id)}><Text style={styles.buttonText}>Add</Text></TouchableOpacity>
          </View>
        )}

        {!project.completed && (
          <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={() => { completeProject(project.id); setOpenProjectId(null); }}>
            <Text style={styles.buttonText}>Mark project complete</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: bgColor }]} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Projects</Text>
      {activeProjects.map(p => {
        const openCount = (p.segments || []).filter(s => !s.done).length;
        const doneCount = (p.segments || []).filter(s => s.done).length;
        return (
          <TouchableOpacity key={p.id} style={[styles.card, { backgroundColor: cardBg }]} onPress={() => setOpenProjectId(p.id)}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{p.name}</Text>
              <Text style={styles.subtitle}>{openCount} open · {doneCount} done{p.targetDate ? ` · Target: ${p.targetDate}` : ''}</Text>
            </View>
            <Text>›</Text>
          </TouchableOpacity>
        );
      })}
      {completedProjects.length > 0 && (
        <View>
          <Text style={styles.section}>Recently finished</Text>
          {completedProjects.map(p => (
            <TouchableOpacity key={p.id} style={[styles.card, { backgroundColor: cardBg, opacity: 0.7 }]} onPress={() => setOpenProjectId(p.id)}>
              <Text style={styles.cardTitle}>{p.name} ✓</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
      {activeProjects.length < 3 && <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={addProject}><Text style={styles.buttonText}>+ New project</Text></TouchableOpacity>}
    </ScrollView>
  );
}

function ListsScreen({ todoItems, addTodo, updateTodo, deleteTodo, toggleTodo, notes, addNote, updateNote, deleteNote, bgColor, cardBg, buttonColor, inputBg, addScheduled, projects, showModal, scheduled, addTodoToProject }) {
  const [newTodo, setNewTodo] = useState('');
  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteBody, setNewNoteBody] = useState('');
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [schedulingTodoId, setSchedulingTodoId] = useState(null);
  const [schedDate, setSchedDate] = useState(new Date());
  const [schedHour, setSchedHour] = useState(9);
  const [schedMinute, setSchedMinute] = useState(0);
  const [schedAmpm, setSchedAmpm] = useState('AM');
  const [schedEndHour, setSchedEndHour] = useState(9);
  const [schedEndMinute, setSchedEndMinute] = useState(30);
  const [schedEndAmpm, setSchedEndAmpm] = useState('AM');
  const [attachToProject, setAttachToProject] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState(null);

  const checkOverlap = (startMin, endMin, dateKeyStr) => {
    return scheduled.some(item => {
      if (item.dateKey !== dateKeyStr) return false;
      const s = timeToMinutes(item.time);
      const e = Math.max(s, timeToMinutes(item.endTime || item.time));
      return startMin < e && endMin > s;
    });
  };

  const scheduleTodo = (todo) => {
    if (attachToProject && selectedProjectId) {
      addTodoToProject(todo.name, selectedProjectId);
      setSchedulingTodoId(null);
      setAttachToProject(false);
      return;
    }
    const time = formatTime(schedHour, schedMinute, schedAmpm);
    const endTime = formatTime(schedEndHour, schedEndMinute, schedEndAmpm);
    const startMin = timeToMinutes(time);
    const endMin = timeToMinutes(endTime);
    const dateKeyStr = dateKey(schedDate);
    if (endMin <= startMin) {
      showModal('Invalid times', 'End time must be after start time.', null);
      return;
    }
    const overlaps = checkOverlap(startMin, endMin, dateKeyStr);
    const doAdd = () => {
      addScheduled({ name: todo.name, time, endTime, categoryId: 0, todoId: todo.id, dateKey: dateKeyStr });
      setSchedulingTodoId(null);
    };
    if (overlaps) {
      showModal('Time overlap', 'This overlaps another item. Override and schedule anyway?', doAdd);
      return;
    }
    doAdd();
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: bgColor }]} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Lists</Text>

      <Text style={styles.section}>To Do</Text>
      {todoItems.map(t => (
        <View key={t.id}>
          <View style={[styles.card, { backgroundColor: cardBg }]}>
            <TouchableOpacity onPress={() => toggleTodo(t.id)} style={styles.check}>
              <Text>{t.done ? '✓' : '○'}</Text>
            </TouchableOpacity>
            <Text style={[styles.cardTitle, t.done && styles.doneText, { flex: 1 }]}>{t.name}</Text>
            {!t.done && <TouchableOpacity onPress={() => setSchedulingTodoId(schedulingTodoId === t.id ? null : t.id)}><Text style={{ color: '#C97B7B' }}>Schedule</Text></TouchableOpacity>}
            <TouchableOpacity onPress={() => deleteTodo(t.id)} style={{ marginLeft: 8 }}><Text style={{ color: '#C97B7B' }}>Delete</Text></TouchableOpacity>
          </View>
          {schedulingTodoId === t.id && (
            <View style={[styles.formCard, { backgroundColor: cardBg }]}>
              <Text style={styles.label}>Schedule or attach</Text>
              <TouchableOpacity style={[styles.checkBox, { backgroundColor: inputBg }]} onPress={() => setAttachToProject(!attachToProject)}>
                <Text>{attachToProject ? '✓' : '○'} Attach to project (no schedule)</Text>
              </TouchableOpacity>
              {attachToProject ? (
                <Dropdown label="Project" value={projects.find(p => p.id === selectedProjectId)?.name || 'Choose'} options={projects.map(p => ({ label: p.name, value: p.id }))} onSelect={o => setSelectedProjectId(o.value)} inputBg={inputBg} cardBg={cardBg} />
              ) : (
                <>
                  <Text style={styles.label}>Date</Text>
                  <TextInput style={[styles.input, { backgroundColor: inputBg }]} value={dateKey(schedDate)} onChangeText={(txt) => { const d = parseDateKey(txt); if (d) setSchedDate(d); }} />
                  <Text style={styles.label}>Start</Text>
                  <View style={styles.row}>
                    <Dropdown value={String(schedHour)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>setSchedHour(o.value)} inputBg={inputBg} cardBg={cardBg} />
                    <Dropdown value={String(schedMinute).padStart(2,'0')} options={MINUTES.map(m=>({label:String(m).padStart(2,'0'),value:m}))} onSelect={o=>setSchedMinute(o.value)} inputBg={inputBg} cardBg={cardBg} />
                    <Dropdown value={schedAmpm} options={AMPM.map(a=>({label:a,value:a}))} onSelect={o=>setSchedAmpm(o.value)} inputBg={inputBg} cardBg={cardBg} />
                  </View>
                  <Text style={styles.label}>End</Text>
                  <View style={styles.row}>
                    <Dropdown value={String(schedEndHour)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>setSchedEndHour(o.value)} inputBg={inputBg} cardBg={cardBg} />
                    <Dropdown value={String(schedEndMinute).padStart(2,'0')} options={MINUTES.map(m=>({label:String(m).padStart(2,'0'),value:m}))} onSelect={o=>setSchedEndMinute(o.value)} inputBg={inputBg} cardBg={cardBg} />
                    <Dropdown value={schedEndAmpm} options={AMPM.map(a=>({label:a,value:a}))} onSelect={o=>setSchedEndAmpm(o.value)} inputBg={inputBg} cardBg={cardBg} />
                  </View>
                </>
              )}
              <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={() => scheduleTodo(t)}><Text style={styles.buttonText}>{attachToProject ? 'Add to project' : 'Add to calendar'}</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setSchedulingTodoId(null)}><Text style={styles.subtitle}>Cancel</Text></TouchableOpacity>
            </View>
          )}
        </View>
      ))}
      <View style={styles.row}>
        <TextInput style={[styles.input, { flex: 1, backgroundColor: inputBg }]} placeholder="New to-do" value={newTodo} onChangeText={setNewTodo} />
        <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={() => { if (newTodo.trim()) { addTodo(newTodo.trim()); setNewTodo(''); } }}><Text style={styles.buttonText}>Add</Text></TouchableOpacity>
      </View>

      <Text style={styles.section}>Notes ({notes.length}/10)</Text>
      {notes.map(n => (
        <View key={n.id}>
          <TouchableOpacity style={[styles.card, { backgroundColor: cardBg }]} onPress={() => { setEditingNoteId(n.id); setEditTitle(n.title); setEditBody(n.body); }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{n.title || 'Note'}</Text>
              <Text style={styles.subtitle} numberOfLines={2}>{n.body}</Text>
            </View>
            <TouchableOpacity onPress={() => deleteNote(n.id)}><Text style={{ color: '#C97B7B' }}>Delete</Text></TouchableOpacity>
          </TouchableOpacity>
          {editingNoteId === n.id && (
            <View style={[styles.formCard, { backgroundColor: cardBg }]}>
              <TextInput style={[styles.input, { backgroundColor: inputBg }]} value={editTitle} onChangeText={setEditTitle} placeholder="Title (optional)" />
              <TextInput style={[styles.input, { backgroundColor: inputBg, minHeight: 80 }]} value={editBody} onChangeText={setEditBody} placeholder="Note" multiline />
              <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={() => { updateNote(n.id, { title: editTitle, body: editBody }); setEditingNoteId(null); }}><Text style={styles.buttonText}>Save</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setEditingNoteId(null)}><Text style={styles.subtitle}>Cancel</Text></TouchableOpacity>
            </View>
          )}
        </View>
      ))}
      {notes.length < 10 && (
        <View style={[styles.formCard, { backgroundColor: cardBg }]}>
          <Text style={styles.label}>New note</Text>
          <TextInput style={[styles.input, { backgroundColor: inputBg }]} placeholder="Title (optional)" value={newNoteTitle} onChangeText={setNewNoteTitle} />
          <TextInput style={[styles.input, { backgroundColor: inputBg, minHeight: 80 }]} placeholder="Note" value={newNoteBody} onChangeText={setNewNoteBody} multiline />
          <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={() => { if (newNoteBody.trim()) { addNote(newNoteTitle.trim(), newNoteBody); setNewNoteTitle(''); setNewNoteBody(''); } }}><Text style={styles.buttonText}>Add note</Text></TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

function SavedScreen({ savedItems, addSaved, updateSaved, deleteSaved, recurring, addRecurring, updateRecurring, deleteRecurring, categories, getCategory, bgColor, cardBg, buttonColor, inputBg }) {
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState(0);
  const [showRecurForm, setShowRecurForm] = useState(false);
  const [rName, setRName] = useState('');
  const [rFreq, setRFreq] = useState('annually');
  const [rMonth, setRMonth] = useState(0);
  const [rDay, setRDay] = useState(1);
  const [editingRecurId, setEditingRecurId] = useState(null);

  const daysInSelectedMonth = new Date(2026, rMonth + 1, 0).getDate();
  const dayOptions = Array.from({ length: daysInSelectedMonth }, (_, i) => i + 1);
  const catOptions = [{ label: 'Other', value: 0 }, ...categories.map(c => ({ label: c.name, value: c.id }))];

  const openEdit = (item) => {
    setEditingId(item.id); setName(item.name); setCategoryId(item.categoryId);
  };

  const save = () => {
    if (!name.trim()) return;
    const item = { name: name.trim(), categoryId };
    if (editingId) updateSaved(editingId, item);
    else addSaved(item);
    setEditingId(null); setName(''); setCategoryId(0);
  };

  const openRecurEdit = (r) => {
    setEditingRecurId(r.id); setRName(r.name); setRFreq(r.freq || 'annually'); setRMonth((r.month || 1) - 1); setRDay(r.day || 1); setShowRecurForm(true);
  };

  const saveRecurring = () => {
    if (!rName.trim()) return;
    const item = { name: rName.trim(), freq: rFreq, month: rMonth + 1, day: rDay };
    if (editingRecurId) updateRecurring(editingRecurId, item);
    else addRecurring(item);
    setShowRecurForm(false); setEditingRecurId(null); setRName('');
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: bgColor }]} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Saved</Text>
      {savedItems.map(item => (
        <View key={item.id}>
          <View style={[styles.card, { backgroundColor: cardBg }]}>
            <TouchableOpacity style={{ flex: 1 }} onPress={() => openEdit(item)}>
              <Text style={styles.cardTitle}>{item.name}</Text>
              <Text style={styles.subtitle}>{getCategory(item.categoryId).name}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => deleteSaved(item.id)}><Text style={{ color: '#C97B7B' }}>Delete</Text></TouchableOpacity>
          </View>
          {editingId === item.id && (
            <View style={[styles.formCard, { backgroundColor: cardBg }]}>
              <Text style={styles.label}>Name</Text>
              <TextInput style={[styles.input, { backgroundColor: inputBg }]} value={name} onChangeText={setName} />
              <Dropdown label="Category" value={getCategory(categoryId).name} options={catOptions} onSelect={o=>setCategoryId(o.value)} inputBg={inputBg} cardBg={cardBg} />
              <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={save}><Text style={styles.buttonText}>Update</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setEditingId(null)}><Text style={styles.subtitle}>Cancel</Text></TouchableOpacity>
            </View>
          )}
        </View>
      ))}

      {editingId === null && (
        <View style={[styles.formCard, { backgroundColor: cardBg }]}>
          <Text style={styles.section}>New saved item</Text>
          <Text style={styles.label}>Name</Text>
          <TextInput style={[styles.input, { backgroundColor: inputBg }]} placeholder="Name" value={name} onChangeText={setName} />
          <Dropdown label="Category" value={getCategory(categoryId).name} options={catOptions} onSelect={o=>setCategoryId(o.value)} inputBg={inputBg} cardBg={cardBg} />
          <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={save}><Text style={styles.buttonText}>Add</Text></TouchableOpacity>
        </View>
      )}

      <Text style={styles.section}>Recurring</Text>
      {recurring.map(r => (
        <View key={r.id} style={[styles.card, { backgroundColor: cardBg }]}>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => openRecurEdit(r)}>
            <Text style={styles.cardTitle}>{r.name}</Text>
            <Text style={styles.subtitle}>{r.freq}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => deleteRecurring(r.id)}><Text style={{ color: '#C97B7B' }}>Delete</Text></TouchableOpacity>
        </View>
      ))}

      {!showRecurForm ? (
        <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={() => { setEditingRecurId(null); setShowRecurForm(true); }}>
          <Text style={styles.buttonText}>+ Add recurring</Text>
        </TouchableOpacity>
      ) : (
        <View style={[styles.formCard, { backgroundColor: cardBg }]}>
          <Text style={styles.label}>Name</Text>
          <TextInput style={[styles.input, { backgroundColor: inputBg }]} placeholder="Name" value={rName} onChangeText={setRName} />
          <Dropdown label="Repeats" value={rFreq} options={RECUR_OPTIONS.filter(o=>o!=='none').map(o=>({label:o,value:o}))} onSelect={o=>setRFreq(o.value)} inputBg={inputBg} cardBg={cardBg} />
          {(rFreq === 'annually' || rFreq === 'monthly') && (
            <>
              {rFreq === 'annually' && <Dropdown label="Month" value={MONTHS[rMonth]} options={MONTHS.map((m,i)=>({label:m,value:i}))} onSelect={o=>setRMonth(o.value)} inputBg={inputBg} cardBg={cardBg} />}
              <Dropdown label="Day" value={String(rDay)} options={dayOptions.map(d=>({label:String(d),value:d}))} onSelect={o=>setRDay(o.value)} inputBg={inputBg} cardBg={cardBg} />
            </>
          )}
          <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={saveRecurring}><Text style={styles.buttonText}>Save</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setShowRecurForm(false)}><Text style={styles.subtitle}>Cancel</Text></TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

function SettingsScreen({ categories, updateCategory, schemeIndex, setSchemeIndex, defaultDayStart, defaultDayEnd, setDefaultDayStart, setDefaultDayEnd, bgColor, cardBg, buttonColor, inputBg }) {
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState('');

  const openEdit = (cat) => {
    setEditingId(cat.id); setName(cat.name); setColor(cat.color);
  };

  const save = () => {
    if (!name.trim()) return;
    updateCategory(editingId, { name: name.trim(), color });
    setEditingId(null);
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: bgColor }]} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Settings</Text>
      <Text style={styles.subtitle}>One scheme sets the look.</Text>

      <Text style={styles.section}>Color scheme</Text>
      <View style={styles.palette}>
        {COLOR_SCHEMES.map((s, i) => (
          <TouchableOpacity key={s.name} style={[styles.schemeSwatch, { backgroundColor: s.bg, borderColor: schemeIndex === i ? '#3A3330' : '#E0D6CE' }]} onPress={() => setSchemeIndex(i)}>
            <View style={[styles.schemeInner, { backgroundColor: s.button }]} />
            <Text style={styles.schemeLabel}>{s.name}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.section}>Default day hours</Text>
      <Text style={styles.label}>Starts at</Text>
      <TimePicker value={defaultDayStart} onChange={setDefaultDayStart} inputBg={inputBg} cardBg={cardBg} />
      <Text style={styles.label}>Ends at</Text>
      <TimePicker value={defaultDayEnd} onChange={setDefaultDayEnd} inputBg={inputBg} cardBg={cardBg} />

      <Text style={styles.section}>Categories</Text>
      <Text style={styles.subtitle}>Eight categories. Pick one of the ten pastels.</Text>
      {categories.map(cat => (
        <View key={cat.id}>
          <TouchableOpacity style={[styles.card, { backgroundColor: cardBg }]} onPress={() => openEdit(cat)}>
            <View style={[styles.colorDot, { backgroundColor: cat.color }]} />
            <Text style={styles.cardTitle}>{cat.name}</Text>
          </TouchableOpacity>
          {editingId === cat.id && (
            <View style={[styles.formCard, { backgroundColor: cardBg }]}>
              <Text style={styles.label}>Name</Text>
              <TextInput style={[styles.input, { backgroundColor: inputBg }]} value={name} onChangeText={setName} />
              <Text style={styles.label}>Color</Text>
              <View style={styles.palette}>
                {PASTEL_COLORS.map(hex => (
                  <TouchableOpacity key={hex} accessibilityLabel={hex} style={[styles.swatch, { backgroundColor: hex, borderColor: color === hex ? '#3A3330' : '#E0D6CE' }]} onPress={() => setColor(hex)} />
                ))}
              </View>
              <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={save}><Text style={styles.buttonText}>Save</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setEditingId(null)}><Text style={styles.subtitle}>Cancel</Text></TouchableOpacity>
            </View>
          )}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  scrollContent: { paddingBottom: 32 },
  loading: { alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '600', color: '#3A3330' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 18, marginHorizontal: 8 },
  section: { fontSize: 16, fontWeight: '600', marginTop: 16, marginBottom: 8, color: '#3A3330' },
  label: { fontSize: 13, color: '#6B5E58', marginBottom: 4, marginTop: 8 },
  subtitle: { color: '#6B5E58', marginBottom: 8 },
  card: { padding: 16, borderRadius: 16, marginBottom: 12, flexDirection: 'row', alignItems: 'center' },
  formCard: { padding: 16, borderRadius: 16, marginBottom: 12, width: '100%', flexDirection: 'column', alignItems: 'stretch' },
  field: { alignSelf: 'stretch', width: '100%' },
  compactField: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 84, marginHorizontal: 2 },
  cardTitle: { fontWeight: '600', fontSize: 16, marginBottom: 4 },
  summaryCard: { padding: 16, borderRadius: 16, marginBottom: 16 },
  block: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, marginBottom: 8 },
  blockStack: { flexDirection: 'column', alignItems: 'stretch' },
  blockMain: { flexDirection: 'row', alignItems: 'center' },
  blockActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 4 },
  openBlock: { borderRadius: 12, marginBottom: 8, justifyContent: 'center', paddingLeft: 16, borderWidth: 1, borderColor: '#E0D6CE', borderStyle: 'dashed' },
  openText: { color: '#6B5E58', fontSize: 13 },
  check: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  checkBox: { flex: 1, padding: 10, borderRadius: 8, marginVertical: 4, marginHorizontal: 2, alignItems: 'center' },
  deleteBtn: { padding: 8 },
  adjustBtn: { paddingHorizontal: 6, paddingVertical: 4 },
  doneText: { textDecorationLine: 'line-through', color: '#6B5E58' },
  button: { padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 12 },
  buttonText: { color: 'white', fontWeight: '600' },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  navBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' },
  navBtnText: { fontSize: 24, color: '#3A3330' },
  todayBtn: { alignSelf: 'center', backgroundColor: 'white', paddingHorizontal: 16, paddingVertical: 6, borderRadius: 16, marginBottom: 12 },
  todayText: { color: '#C97B7B', fontWeight: '600' },
  input: { padding: 12, borderRadius: 8, marginBottom: 8, width: '100%' },
  dropdown: { padding: 12, borderRadius: 8, flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8, minHeight: 44 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', width: '100%', marginBottom: 4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', padding: 24 },
  modalContent: { borderRadius: 16, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '600', marginBottom: 8 },
  modalMessage: { color: '#6B5E58', marginBottom: 16 },
  modalButtons: { flexDirection: 'row', gap: 10 },
  modalBtn: { flex: 1, padding: 12, borderRadius: 12, alignItems: 'center' },
  modalItem: { padding: 14, borderBottomWidth: 1, borderBottomColor: '#F5F0EB' },
  quickChip: { backgroundColor: 'white', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginRight: 8 },
  chipText: { fontSize: 13, color: '#3A3330' },
  holidayBanner: { backgroundColor: '#EDE8F5', padding: 10, borderRadius: 12, marginBottom: 8 },
  holidayText: { fontWeight: '600', color: '#3A3330' },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calHeader: { width: '14.28%', textAlign: 'center', fontWeight: '600', fontSize: 12, marginBottom: 8 },
  calCell: { width: '14.28%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  selectedDay: { borderWidth: 2, borderColor: '#3A3330', borderRadius: 20 },
  todayDay: { borderWidth: 1, borderColor: '#C97B7B', borderRadius: 20 },
  calDay: { fontSize: 14 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#C97B7B', marginTop: 2 },
  importantIcon: { position: 'absolute', top: 2, right: 2, fontSize: 10, color: '#C97B7B' },
  colorDot: { width: 20, height: 20, borderRadius: 10, marginRight: 12 },
  palette: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
  schemeSwatch: { width: '46%', minHeight: 84, borderRadius: 12, margin: 4, borderWidth: 2, alignItems: 'center', justifyContent: 'center', padding: 6 },
  schemeInner: { width: 24, height: 24, borderRadius: 12, marginBottom: 4 },
  schemeLabel: { fontSize: 10, color: '#3A3330', textAlign: 'center' },
  swatch: { width: 36, height: 36, borderRadius: 18, margin: 4, borderWidth: 2 }
});
