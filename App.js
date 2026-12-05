// UI refinements: overlap flag, even form rows, button color, calendar outline, auto contrast for cards
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, TextInput, Modal } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';

const Tab = createBottomTabNavigator();

const PASTEL_PALETTE = [
  '#F8E8E8', '#E8F0E8', '#EDE8F5', '#E8EEF8', '#F5F0EB',
  '#FDE8E0', '#F8F0E0', '#F4C7C3', '#E0F0E8', '#FFFFFF', '#F0F0F0'
];

const DEFAULT_CATEGORIES = [
  { id: 1, name: 'Chore', color: '#E8F0E8' },
  { id: 2, name: 'Downtime', color: '#F8E8E8' },
  { id: 3, name: 'Errand', color: '#E8EEF8' },
  { id: 4, name: 'Commitment', color: '#EDE8F5' },
  { id: 5, name: 'Faith', color: '#F8F0E0' },
  { id: 6, name: 'Project', color: '#F4C7C3' },
];

const OTHER_CATEGORY = { id: 0, name: 'Other', color: '#FFFFFF' };

const STARTER_ITEMS = [
  { id: 1, name: 'Laundry', categoryId: 1 },
  { id: 2, name: 'Tidy kitchen', categoryId: 1 },
  { id: 3, name: 'Prayer', categoryId: 5 },
  { id: 4, name: 'Bible study', categoryId: 5 },
  { id: 5, name: 'Grocery shopping', categoryId: 3 },
  { id: 6, name: 'Work shift', categoryId: 4 },
  { id: 7, name: 'Meal prep', categoryId: 1 },
  { id: 8, name: 'Family time', categoryId: 2 },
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

function addDays(d, n) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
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

// Simple contrast helper: light backgrounds get slightly darker cards
function getCardColor(bg) {
  if (!bg || bg === '#FFFFFF' || bg === '#FDF8F3' || bg === '#F5F0EB') return '#FFFFFF';
  return '#FDF8F3';
}

function getOpenBlockColor(bg) {
  return '#F5F0EB';
}

export default function App() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [scheduled, setScheduled] = useState([]);
  const [savedItems, setSavedItems] = useState(STARTER_ITEMS);
  const [recurring, setRecurring] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [bgColor, setBgColor] = useState('#FDF8F3');
  const [buttonColor, setButtonColor] = useState('#F4C7C3');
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
  const [openProjectId, setOpenProjectId] = useState(null);

  const todayKey = dateKey(new Date());
  const viewKey = dateKey(currentDate);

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

  const addScheduled = (item) => setScheduled([...scheduled, { ...item, id: Date.now(), dateKey: viewKey, done: false, important: false }]);
  const updateScheduled = (id, updates) => setScheduled(scheduled.map(s => s.id === id ? { ...s, ...updates } : s));
  const deleteScheduled = (id) => setScheduled(scheduled.filter(s => s.id !== id));
  const toggleDone = (id) => setScheduled(scheduled.map(s => s.id === id ? { ...s, done: !s.done } : s));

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

  const dayScheduled = scheduled.filter(s => s.dateKey === viewKey);
  const homeScheduled = scheduled.filter(s => s.dateKey === todayKey && !s.done);

  const getCategory = (id) => id === 0 ? OTHER_CATEGORY : (categories.find(c => c.id === id) || OTHER_CATEGORY);

  const cardBg = getCardColor(bgColor);
  const openBg = getOpenBlockColor(bgColor);

  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <Tab.Navigator screenOptions={{
        tabBarActiveTintColor: buttonColor,
        tabBarInactiveTintColor: '#6B5E58',
        headerStyle: { backgroundColor: bgColor },
        headerTitleStyle: { color: '#3A3330' }
      }}>
        <Tab.Screen name="Home">{() => <HomeScreen scheduled={homeScheduled} categories={categories} bgColor={bgColor} cardBg={cardBg} getDayBounds={getDayBounds} todayKey={todayKey} getCategory={getCategory} buttonColor={buttonColor} />}</Tab.Screen>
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
            savedItems={savedItems}
            holidays={US_HOLIDAYS}
            recurring={recurring}
            addRecurring={addRecurring}
            categories={categories}
            getCategory={getCategory}
            bgColor={bgColor}
            cardBg={cardBg}
            openBg={openBg}
            buttonColor={buttonColor}
            dayBounds={getDayBounds(viewKey)}
            setDayBounds={(start, end) => setDayBounds(viewKey, start, end)}
            projects={projects.filter(p => !p.completed)}
            openProjectId={openProjectId}
            setOpenProjectId={setOpenProjectId}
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
          />
        )}</Tab.Screen>
        <Tab.Screen name="Settings">{() => (
          <SettingsScreen
            categories={categories}
            updateCategory={updateCategory}
            bgColor={bgColor}
            setBgColor={setBgColor}
            buttonColor={buttonColor}
            setButtonColor={setButtonColor}
            defaultDayStart={defaultDayStart}
            defaultDayEnd={defaultDayEnd}
            setDefaultDayStart={setDefaultDayStart}
            setDefaultDayEnd={setDefaultDayEnd}
            cardBg={cardBg}
          />
        )}</Tab.Screen>
      </Tab.Navigator>
    </NavigationContainer>
  );
}

function Dropdown({ label, value, options, onSelect }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ flex: 1, marginHorizontal: 2 }}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TouchableOpacity style={styles.dropdown} onPress={() => setOpen(true)}>
        <Text numberOfLines={1}>{value ?? '—'}</Text>
        <Text>▼</Text>
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} onPress={() => setOpen(false)}>
          <View style={styles.modalContent}>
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

function HomeScreen({ scheduled, categories, bgColor, cardBg, getDayBounds, todayKey, getCategory, buttonColor }) {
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

  return (
    <ScrollView style={[styles.container, { backgroundColor: bgColor }]}>
      <Text style={styles.title}>Today</Text>
      <Text style={styles.subtitle}>{now.toLocaleDateString()} · {now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</Text>
      <View style={[styles.summaryCard, { backgroundColor: cardBg }]}>
        <Text style={styles.section}>Day summary</Text>
        {Object.entries(summary).map(([name, mins]) => (
          <Text key={name} style={styles.subtitle}>{name}: {(mins / 60).toFixed(1)}h</Text>
        ))}
        <Text style={styles.subtitle}>Open: {(openMinutes / 60).toFixed(1)}h</Text>
      </View>
      <Text style={styles.section}>Next up</Text>
      {sorted.slice(0, 3).map(item => (
        <View key={item.id} style={[styles.card, { backgroundColor: cardBg }]}>
          <Text style={styles.cardTitle}>{item.name} {item.important ? '★' : ''}</Text>
          <Text style={styles.subtitle}>{item.time} – {item.endTime || item.time}</Text>
        </View>
      ))}
      {sorted.length === 0 && <Text style={styles.subtitle}>Nothing scheduled yet</Text>}
    </ScrollView>
  );
}

function DayScreen({ currentDate, changeDay, goToday, scheduled, addScheduled, updateScheduled, deleteScheduled, toggleDone, savedItems, holidays, recurring, addRecurring, categories, getCategory, bgColor, cardBg, openBg, buttonColor, dayBounds, setDayBounds, projects, openProjectId, setOpenProjectId }) {
  const [showAdd, setShowAdd] = useState(false);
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
  const [showHours, setShowHours] = useState(false);
  const [quickDur, setQuickDur] = useState(null);
  const [showProjectAdd, setShowProjectAdd] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [selectedStepId, setSelectedStepId] = useState(null);
  const [overrideOverlap, setOverrideOverlap] = useState(false);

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
    setOverrideOverlap(false);
    setShowAdd(true);
  };

  const applyQuick = (mins) => {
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
      const e = timeToMinutes(item.endTime || item.time);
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
      Alert.alert('Invalid times', 'End time must be after start time.');
      return;
    }
    const overlaps = checkOverlap(startMin, endMin, editingId);
    if (overlaps && !overrideOverlap) {
      Alert.alert('Overlap', 'This overlaps another item. Tap again to override.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Override', onPress: () => { setOverrideOverlap(true); setTimeout(saveItem, 100); } }
      ]);
      return;
    }
    const item = { name: name.trim(), time, endTime, categoryId, important };
    if (editingId) updateScheduled(editingId, item);
    else addScheduled(item);
    if (recur !== 'none' && !editingId) {
      addRecurring({ name: name.trim(), freq: recur, month: currentDate.getMonth() + 1, day: currentDate.getDate(), weekday: currentDate.getDay(), time, endTime, categoryId });
    }
    resetForm();
  };

  const resetForm = () => {
    setName(''); setStartHour(9); setStartMinute(0); setStartAmpm('AM');
    setEndHour(9); setEndMinute(30); setEndAmpm('AM');
    setCategoryId(0); setImportant(false); setRecur('none'); setQuickDur(null); setOverrideOverlap(false); setEditingId(null); setShowAdd(false);
  };

  const scheduleFromSaved = (item) => {
    setName(item.name); setCategoryId(item.categoryId); setEditingId(null); setRecur('none'); setShowAdd(true);
  };

  const quickAddProject = () => {
    if (!selectedProjectId || !selectedStepId) return;
    const project = projects.find(p => p.id === selectedProjectId);
    const step = project?.segments.find(s => s.id === selectedStepId);
    if (!project || !step) return;
    const time = formatTime(startHour, startMinute, startAmpm);
    const endTime = formatTime(endHour, endMinute, endAmpm);
    addScheduled({ name: `${project.name}: ${step.name}`, time, endTime, categoryId: 6, projectId: project.id, stepId: step.id, important });
    setShowProjectAdd(false);
    setSelectedProjectId(null);
    setSelectedStepId(null);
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

  return (
    <ScrollView style={[styles.container, { backgroundColor: bgColor }]}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => changeDay(-1)} style={styles.navBtn}><Text style={styles.navBtnText}>‹</Text></TouchableOpacity>
        <Text style={styles.title}>{currentDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</Text>
        <TouchableOpacity onPress={() => changeDay(1)} style={styles.navBtn}><Text style={styles.navBtnText}>›</Text></TouchableOpacity>
      </View>
      <TouchableOpacity style={styles.todayBtn} onPress={goToday}><Text style={styles.todayText}>Today</Text></TouchableOpacity>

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
        <View style={[styles.card, { backgroundColor: cardBg }]}>
          <Text style={styles.label}>Start</Text>
          <TimePicker value={dayBounds.start} onChange={(t) => setDayBounds(t, dayBounds.end)} />
          <Text style={styles.label}>End</Text>
          <TimePicker value={dayBounds.end} onChange={(t) => setDayBounds(dayBounds.start, t)} />
        </View>
      )}

      {holiday && <View style={styles.holidayBanner}><Text style={styles.holidayText}>🎉 {holiday}</Text></View>}
      {dayRecurring.map(r => <View key={r.id} style={styles.holidayBanner}><Text style={styles.holidayText}>↻ {r.name}</Text></View>)}

      {dayBlocks.map((block, i) => {
        if (block.type === 'open') {
          const height = Math.max(40, ((block.end - block.start) / 60) * 50);
          return <View key={i} style={[styles.openBlock, { minHeight: height, backgroundColor: openBg }]}><Text style={styles.openText}>Open · {minutesToTime(block.start)} – {minutesToTime(block.end)}</Text></View>;
        }
        const item = block.item;
        const cat = getCategory(item.categoryId);
        const height = Math.max(50, ((block.end - block.start) / 60) * 70);
        return (
          <View key={item.id} style={[styles.block, { minHeight: height, backgroundColor: cat.color }]}>
            <TouchableOpacity onPress={() => toggleDone(item.id)} style={styles.check}><Text>{item.done ? '✓' : '○'}</Text></TouchableOpacity>
            <TouchableOpacity style={{ flex: 1 }} onPress={() => openEdit(item)}>
              <Text style={[styles.cardTitle, item.done && styles.doneText]}>{item.name} {item.important ? '★' : ''}</Text>
              <Text style={styles.subtitle}>{item.time} – {item.endTime || item.time}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => deleteScheduled(item.id)} style={styles.deleteBtn}><Text style={{ color: '#C97B7B' }}>✕</Text></TouchableOpacity>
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
      </ScrollView>

      {showProjectAdd && (
        <View style={[styles.card, { backgroundColor: cardBg }]}>
          <Text style={styles.section}>Add from project</Text>
          <Dropdown label="Project" value={selectedProject?.name || 'Choose'} options={projects.map(p => ({ label: p.name, value: p.id }))} onSelect={o => { setSelectedProjectId(o.value); setSelectedStepId(null); }} />
          {selectedProject && (
            <Dropdown label="Step" value={selectedProject.segments.find(s => s.id === selectedStepId)?.name || 'Choose'} options={selectedProject.segments.filter(s => !s.done).map(s => ({ label: s.name, value: s.id }))} onSelect={o => setSelectedStepId(o.value)} />
          )}
          <Text style={styles.label}>Start</Text>
          <View style={styles.row}>
            <Dropdown value={String(startHour)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>setStartHour(o.value)} />
            <Dropdown value={String(startMinute).padStart(2,'0')} options={MINUTES.map(m=>({label:String(m).padStart(2,'0'),value:m}))} onSelect={o=>setStartMinute(o.value)} />
            <Dropdown value={startAmpm} options={AMPM.map(a=>({label:a,value:a}))} onSelect={o=>setStartAmpm(o.value)} />
          </View>
          <Text style={styles.label}>End</Text>
          <View style={styles.row}>
            <Dropdown value={String(endHour)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>setEndHour(o.value)} />
            <Dropdown value={String(endMinute).padStart(2,'0')} options={MINUTES.map(m=>({label:String(m).padStart(2,'0'),value:m}))} onSelect={o=>setEndMinute(o.value)} />
            <Dropdown value={endAmpm} options={AMPM.map(a=>({label:a,value:a}))} onSelect={o=>setEndAmpm(o.value)} />
          </View>
          <View style={styles.row}>
            <TouchableOpacity style={styles.checkBox} onPress={() => setImportant(!important)}>
              <Text>{important ? '★' : '○'} Overview</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={quickAddProject}><Text style={styles.buttonText}>Add to day</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setShowProjectAdd(false)}><Text style={styles.subtitle}>Cancel</Text></TouchableOpacity>
        </View>
      )}

      {!showAdd ? (
        <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={() => { resetForm(); setShowAdd(true); }}>
          <Text style={styles.buttonText}>+ New</Text>
        </TouchableOpacity>
      ) : (
        <View style={[styles.card, { backgroundColor: cardBg }]}>
          <Text style={styles.section}>{editingId ? 'Edit item' : 'New item'}</Text>
          <Text style={styles.label}>Name</Text>
          <TextInput style={styles.input} placeholder="Name" value={name} onChangeText={setName} />

          <Text style={styles.label}>Start</Text>
          <View style={styles.row}>
            <Dropdown value={String(startHour)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>setStartHour(o.value)} />
            <Dropdown value={String(startMinute).padStart(2,'0')} options={MINUTES.map(m=>({label:String(m).padStart(2,'0'),value:m}))} onSelect={o=>setStartMinute(o.value)} />
            <Dropdown value={startAmpm} options={AMPM.map(a=>({label:a,value:a}))} onSelect={o=>setStartAmpm(o.value)} />
          </View>

          <Dropdown label="Quick duration" value={quickDur ? `${quickDur} min` : 'None'} options={[{label:'None',value:null}, ...QUICK_DURATIONS.map(m=>({label:`${m} min`,value:m}))]} onSelect={o=>{ if(o.value) applyQuick(o.value); else setQuickDur(null); }} />

          <Text style={styles.label}>End</Text>
          <View style={styles.row}>
            <Dropdown value={String(endHour)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>setEndHour(o.value)} />
            <Dropdown value={String(endMinute).padStart(2,'0')} options={MINUTES.map(m=>({label:String(m).padStart(2,'0'),value:m}))} onSelect={o=>setEndMinute(o.value)} />
            <Dropdown value={endAmpm} options={AMPM.map(a=>({label:a,value:a}))} onSelect={o=>setEndAmpm(o.value)} />
          </View>

          <View style={styles.row}>
            <Dropdown label="Category" value={getCategory(categoryId).name} options={catOptions} onSelect={o=>setCategoryId(o.value)} />
          </View>
          <View style={styles.row}>
            <TouchableOpacity style={styles.checkBox} onPress={() => setImportant(!important)}>
              <Text>{important ? '★' : '○'} Overview</Text>
            </TouchableOpacity>
            {!editingId && <Dropdown label="Recurring" value={recur} options={RECUR_OPTIONS.map(o=>({label:o,value:o}))} onSelect={o=>setRecur(o.value)} />}
          </View>

          <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={saveItem}><Text style={styles.buttonText}>{editingId ? 'Update' : 'Add to day'}</Text></TouchableOpacity>
          <TouchableOpacity onPress={resetForm}><Text style={styles.subtitle}>Cancel</Text></TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

function TimePicker({ value, onChange }) {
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
      <Dropdown value={String(hour)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>update(o.value, minute, ampm)} />
      <Dropdown value={String(minute).padStart(2,'0')} options={MINUTES.map(m=>({label:String(m).padStart(2,'0'),value:m}))} onSelect={o=>update(hour, o.value, ampm)} />
      <Dropdown value={ampm} options={AMPM.map(a=>({label:a,value:a}))} onSelect={o=>update(hour, minute, o.value)} />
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
    <ScrollView style={[styles.container, { backgroundColor: bgColor }]}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => setViewMonth(new Date(year, month - 1, 1))} style={styles.navBtn}><Text style={styles.navBtnText}>‹</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => setShowJump(!showJump)}>
          <Text style={styles.title}>{viewMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setViewMonth(new Date(year, month + 1, 1))} style={styles.navBtn}><Text style={styles.navBtnText}>›</Text></TouchableOpacity>
      </View>
      <TouchableOpacity style={styles.todayBtn} onPress={() => { const t = new Date(); setViewMonth(new Date(t.getFullYear(), t.getMonth(), 1)); setCurrentDate(t); }}>
        <Text style={styles.todayText}>Today</Text>
      </TouchableOpacity>
      {showJump && (
        <View style={[styles.card, { backgroundColor: cardBg }]}>
          <Text style={styles.label}>Year</Text>
          <TextInput style={styles.input} value={jumpYear} onChangeText={setJumpYear} keyboardType="numeric" />
          <Dropdown label="Month" value={MONTHS[jumpMonth]} options={MONTHS.map((m,i)=>({label:m,value:i}))} onSelect={o=>setJumpMonth(o.value)} />
          <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={jumpTo}><Text style={styles.buttonText}>Go</Text></TouchableOpacity>
        </View>
      )}
      <View style={styles.calendarGrid}>
        {['S','M','T','W','T','F','S'].map(d => <Text key={d} style={styles.calHeader}>{d}</Text>)}
        {cells.map((day, i) => (
          <TouchableOpacity key={i} style={[styles.calCell, isSelected(day) && styles.selectedDay, isToday(day) && !isSelected(day) && styles.todayDay]} onPress={() => day && setCurrentDate(new Date(year, month, day))}>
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

function ProjectsScreen({ projects, setProjects, updateProject, completeProject, pruneCompleted, bgColor, cardBg, buttonColor, addScheduled, currentDate, setCurrentDate, openProjectId, setOpenProjectId }) {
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
    if (activeProjects.length >= 3) {
      Alert.alert('Limit reached', 'You can have up to 3 active projects. Complete or remove one first.');
      return;
    }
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
    if (openCount >= 8) {
      Alert.alert('Open steps full', 'Finish or check off some steps before adding more.');
      return;
    }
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
      <ScrollView style={[styles.container, { backgroundColor: bgColor }]}>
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
          <View style={[styles.card, { backgroundColor: cardBg }]}>
            <Text style={styles.label}>Schedule this step</Text>
            <Text style={styles.label}>Date</Text>
            <TextInput style={styles.input} value={dateKey(schedDate)} onChangeText={(t) => { const d = new Date(t); if (!isNaN(d)) setSchedDate(d); }} />
            <Text style={styles.label}>Start</Text>
            <View style={styles.row}>
              <Dropdown value={String(schedHour)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>setSchedHour(o.value)} />
              <Dropdown value={String(schedMinute).padStart(2,'0')} options={MINUTES.map(m=>({label:String(m).padStart(2,'0'),value:m}))} onSelect={o=>setSchedMinute(o.value)} />
              <Dropdown value={schedAmpm} options={AMPM.map(a=>({label:a,value:a}))} onSelect={o=>setSchedAmpm(o.value)} />
            </View>
            <Text style={styles.label}>End</Text>
            <View style={styles.row}>
              <Dropdown value={String(schedEndHour)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>setSchedEndHour(o.value)} />
              <Dropdown value={String(schedEndMinute).padStart(2,'0')} options={MINUTES.map(m=>({label:String(m).padStart(2,'0'),value:m}))} onSelect={o=>setSchedEndMinute(o.value)} />
              <Dropdown value={schedEndAmpm} options={AMPM.map(a=>({label:a,value:a}))} onSelect={o=>setSchedEndAmpm(o.value)} />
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
    <ScrollView style={[styles.container, { backgroundColor: bgColor }]}>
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

function SavedScreen({ savedItems, addSaved, updateSaved, deleteSaved, recurring, addRecurring, updateRecurring, deleteRecurring, categories, getCategory, bgColor, cardBg, buttonColor }) {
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
    <ScrollView style={[styles.container, { backgroundColor: bgColor }]}>
      <Text style={styles.title}>Saved</Text>
      {savedItems.map(item => (
        <View key={item.id}>
          <View style={[styles.card, { backgroundColor: cardBg }]}>
            <TouchableOpacity style={{ flex: 1 }} onPress={() => openEdit(item)}>
              <Text style={styles.cardTitle}>{item.name}</Text>
              <Text style={styles.subtitle}>{getCategory(item.categoryId).name}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => deleteSaved(item.id)}><Text style={{ color: '#C97B7B' }}>✕</Text></TouchableOpacity>
          </View>
          {editingId === item.id && (
            <View style={[styles.card, { backgroundColor: cardBg }]}>
              <Text style={styles.label}>Name</Text>
              <TextInput style={styles.input} value={name} onChangeText={setName} />
              <Dropdown label="Category" value={getCategory(categoryId).name} options={catOptions} onSelect={o=>setCategoryId(o.value)} />
              <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={save}><Text style={styles.buttonText}>Update</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setEditingId(null)}><Text style={styles.subtitle}>Cancel</Text></TouchableOpacity>
            </View>
          )}
        </View>
      ))}

      {editingId === null && (
        <View style={[styles.card, { backgroundColor: cardBg }]}>
          <Text style={styles.section}>New saved item</Text>
          <Text style={styles.label}>Name</Text>
          <TextInput style={styles.input} placeholder="Name" value={name} onChangeText={setName} />
          <Dropdown label="Category" value={getCategory(categoryId).name} options={catOptions} onSelect={o=>setCategoryId(o.value)} />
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
          <TouchableOpacity onPress={() => deleteRecurring(r.id)}><Text style={{ color: '#C97B7B' }}>✕</Text></TouchableOpacity>
        </View>
      ))}

      {!showRecurForm ? (
        <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={() => { setEditingRecurId(null); setShowRecurForm(true); }}>
          <Text style={styles.buttonText}>+ Add recurring</Text>
        </TouchableOpacity>
      ) : (
        <View style={[styles.card, { backgroundColor: cardBg }]}>
          <Text style={styles.label}>Name</Text>
          <TextInput style={styles.input} placeholder="Name" value={rName} onChangeText={setRName} />
          <Dropdown label="Repeats" value={rFreq} options={RECUR_OPTIONS.filter(o=>o!=='none').map(o=>({label:o,value:o}))} onSelect={o=>setRFreq(o.value)} />
          {(rFreq === 'annually' || rFreq === 'monthly') && (
            <>
              {rFreq === 'annually' && <Dropdown label="Month" value={MONTHS[rMonth]} options={MONTHS.map((m,i)=>({label:m,value:i}))} onSelect={o=>setRMonth(o.value)} />}
              <Dropdown label="Day" value={String(rDay)} options={dayOptions.map(d=>({label:String(d),value:d}))} onSelect={o=>setRDay(o.value)} />
            </>
          )}
          <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={saveRecurring}><Text style={styles.buttonText}>Save</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setShowRecurForm(false)}><Text style={styles.subtitle}>Cancel</Text></TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

function SettingsScreen({ categories, updateCategory, bgColor, setBgColor, buttonColor, setButtonColor, defaultDayStart, defaultDayEnd, setDefaultDayStart, setDefaultDayEnd, cardBg }) {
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
    <ScrollView style={[styles.container, { backgroundColor: bgColor }]}>
      <Text style={styles.title}>Settings</Text>
      <Text style={styles.subtitle}>Background, buttons, and categories.</Text>

      <Text style={styles.section}>Background</Text>
      <View style={styles.palette}>
        {PASTEL_PALETTE.map(c => (
          <TouchableOpacity key={c} style={[styles.swatch, { backgroundColor: c }, bgColor === c && styles.selectedSwatch]} onPress={() => setBgColor(c)} />
        ))}
      </View>

      <Text style={styles.section}>Buttons</Text>
      <View style={styles.palette}>
        {PASTEL_PALETTE.map(c => (
          <TouchableOpacity key={c} style={[styles.swatch, { backgroundColor: c }, buttonColor === c && styles.selectedSwatch]} onPress={() => setButtonColor(c)} />
        ))}
      </View>

      <Text style={styles.section}>Default day hours</Text>
      <Text style={styles.label}>Starts at</Text>
      <TimePicker value={defaultDayStart} onChange={setDefaultDayStart} />
      <Text style={styles.label}>Ends at</Text>
      <TimePicker value={defaultDayEnd} onChange={setDefaultDayEnd} />

      <Text style={styles.section}>Categories</Text>
      {categories.map(cat => (
        <View key={cat.id}>
          <TouchableOpacity style={[styles.card, { backgroundColor: cardBg }]} onPress={() => openEdit(cat)}>
            <View style={[styles.colorDot, { backgroundColor: cat.color }]} />
            <Text style={styles.cardTitle}>{cat.name}</Text>
          </TouchableOpacity>
          {editingId === cat.id && (
            <View style={[styles.card, { backgroundColor: cardBg }]}>
              <Text style={styles.label}>Name</Text>
              <TextInput style={styles.input} value={name} onChangeText={setName} />
              <Text style={styles.label}>Color</Text>
              <View style={styles.palette}>
                {PASTEL_PALETTE.map(c => (
                  <TouchableOpacity key={c} style={[styles.swatch, { backgroundColor: c }, color === c && styles.selectedSwatch]} onPress={() => setColor(c)} />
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
  container: { flex: 1, padding: 20 },
  title: { fontSize: 24, fontWeight: '600', color: '#3A3330' },
  section: { fontSize: 16, fontWeight: '600', marginTop: 16, marginBottom: 8, color: '#3A3330' },
  label: { fontSize: 13, color: '#6B5E58', marginBottom: 4, marginTop: 8 },
  subtitle: { color: '#6B5E58', marginBottom: 8 },
  card: { padding: 16, borderRadius: 16, marginBottom: 12, flexDirection: 'row', alignItems: 'center' },
  cardTitle: { fontWeight: '600', fontSize: 16, marginBottom: 4 },
  summaryCard: { padding: 16, borderRadius: 16, marginBottom: 16 },
  block: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, marginBottom: 8 },
  openBlock: { borderRadius: 12, marginBottom: 8, justifyContent: 'center', paddingLeft: 16, borderWidth: 1, borderColor: '#E0D6CE', borderStyle: 'dashed' },
  openText: { color: '#6B5E58', fontSize: 13 },
  check: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  checkBox: { flex: 1, padding: 10, borderRadius: 8, backgroundColor: '#F5F0EB', marginVertical: 4, marginHorizontal: 2, alignItems: 'center' },
  deleteBtn: { padding: 8 },
  doneText: { textDecorationLine: 'line-through', color: '#6B5E58' },
  button: { padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 12 },
  buttonText: { color: 'white', fontWeight: '600' },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  navBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' },
  navBtnText: { fontSize: 24, color: '#3A3330' },
  todayBtn: { alignSelf: 'center', backgroundColor: 'white', paddingHorizontal: 16, paddingVertical: 6, borderRadius: 16, marginBottom: 12 },
  todayText: { color: '#C97B7B', fontWeight: '600' },
  input: { backgroundColor: '#F5F0EB', padding: 12, borderRadius: 8, marginBottom: 8 },
  dropdown: { backgroundColor: '#F5F0EB', padding: 12, borderRadius: 8, flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8, minHeight: 44 },
  row: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', padding: 40 },
  modalContent: { backgroundColor: 'white', borderRadius: 16, padding: 12 },
  modalItem: { padding: 14, borderBottomWidth: 1, borderBottomColor: '#F5F0EB' },
  quickChip: { backgroundColor: 'white', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginRight: 8 },
  chipText: { fontSize: 13, color: '#3A3330' },
  holidayBanner: { backgroundColor: '#EDE8F5', padding: 10, borderRadius: 12, marginBottom: 8 },
  holidayText: { fontWeight: '600', color: '#3A3330' },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calHeader: { width: '14.28%', textAlign: 'center', fontWeight: '600', marginBottom: 8 },
  calCell: { width: '14.28%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  selectedDay: { borderWidth: 2, borderColor: '#3A3330', borderRadius: 20 },
  todayDay: { borderWidth: 1, borderColor: '#C97B7B', borderRadius: 20 },
  calDay: { fontSize: 14 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#C97B7B', marginTop: 2 },
  importantIcon: { position: 'absolute', top: 2, right: 2, fontSize: 10, color: '#C97B7B' },
  colorDot: { width: 20, height: 20, borderRadius: 10, marginRight: 12 },
  palette: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
  swatch: { width: 36, height: 36, borderRadius: 18, margin: 4 },
  selectedSwatch: { borderWidth: 3, borderColor: '#3A3330' }
});
