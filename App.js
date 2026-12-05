import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, TextInput, Modal } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';

const Tab = createBottomTabNavigator();

const PASTEL_PALETTE = [
  '#F8E8E8', '#E8F0E8', '#EDE8F5', '#E8EEF8', '#F5F0EB',
  '#FDE8E0', '#F8F0E0', '#F4C7C3', '#E0F0E8', '#FFFFFF'
];

const DEFAULT_CATEGORIES = [
  { id: 1, name: 'Chore', color: '#E8F0E8' },
  { id: 2, name: 'Downtime', color: '#F8E8E8' },
  { id: 3, name: 'Errand', color: '#E8EEF8' },
  { id: 4, name: 'Commitment', color: '#EDE8F5' },
  { id: 5, name: 'Faith', color: '#F8F0E0' },
  { id: 6, name: 'Other', color: '#FFFFFF' },
];

const STARTER_ITEMS = [
  { id: 1, name: 'Laundry', hours: 1, minutes: 0, categoryId: 1 },
  { id: 2, name: 'Tidy kitchen', hours: 0, minutes: 30, categoryId: 1 },
  { id: 3, name: 'Prayer', hours: 0, minutes: 15, categoryId: 5 },
  { id: 4, name: 'Bible study', hours: 0, minutes: 30, categoryId: 5 },
  { id: 5, name: 'Grocery shopping', hours: 1, minutes: 0, categoryId: 3 },
  { id: 6, name: 'Work shift', hours: 4, minutes: 0, categoryId: 4 },
  { id: 7, name: 'Meal prep', hours: 0, minutes: 45, categoryId: 1 },
  { id: 8, name: 'Family time', hours: 1, minutes: 0, categoryId: 2 },
];

const DAY_START = 6 * 60;
const DAY_END = 22 * 60;
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const RECUR_OPTIONS = ['none', 'daily', 'weekly', 'monthly', 'annually'];
const HOURS = Array.from({ length: 13 }, (_, i) => i);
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
  let h = parseInt(match[1]);
  const m = parseInt(match[2] || 0);
  const ampm = match[3].toUpperCase();
  return { hour: h, minute: m, ampm };
}

function formatTime(hour, minute, ampm) {
  return `${hour}:${minute.toString().padStart(2,'0')} ${ampm}`;
}

function durationToMinutes(hours, minutes) {
  return (parseInt(hours) || 0) * 60 + (parseInt(minutes) || 0);
}

export default function App() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [scheduled, setScheduled] = useState([]);
  const [savedItems, setSavedItems] = useState(STARTER_ITEMS);
  const [recurring, setRecurring] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [bgColor, setBgColor] = useState('#FDF8F3');
  const [projects, setProjects] = useState([
    { id: 1, name: 'Spare room', completed: false, segments: [
      { id: 1, name: 'Sort items', done: true },
      { id: 2, name: 'Pack donations', done: false },
      { id: 3, name: 'Deep clean', done: false }
    ]}
  ]);

  const todayKey = dateKey(new Date());
  const viewKey = dateKey(currentDate);

  const changeDay = (delta) => setCurrentDate(addDays(currentDate, delta));
  const goToday = () => setCurrentDate(new Date());

  const addScheduled = (item) => setScheduled([...scheduled, { ...item, id: Date.now(), dateKey: viewKey, done: false }]);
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

  const dayScheduled = scheduled.filter(s => s.dateKey === viewKey);
  const homeScheduled = scheduled.filter(s => s.dateKey === todayKey && !s.done);

  const getCategory = (id) => categories.find(c => c.id === id) || { name: 'Other', color: '#FFFFFF' };

  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <Tab.Navigator screenOptions={{
        tabBarActiveTintColor: '#C97B7B',
        tabBarInactiveTintColor: '#6B5E58',
        headerStyle: { backgroundColor: bgColor },
        headerTitleStyle: { color: '#3A3330' }
      }}>
        <Tab.Screen name="Home">{() => <HomeScreen scheduled={homeScheduled} categories={categories} bgColor={bgColor} />}</Tab.Screen>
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
          />
        )}</Tab.Screen>
        <Tab.Screen name="Calendar">{() => (
          <CalendarScreen
            currentDate={currentDate}
            setCurrentDate={setCurrentDate}
            scheduled={scheduled}
            holidays={US_HOLIDAYS}
            recurring={recurring}
            bgColor={bgColor}
          />
        )}</Tab.Screen>
        <Tab.Screen name="Projects">{() => <ProjectsScreen projects={projects} setProjects={setProjects} bgColor={bgColor} />}</Tab.Screen>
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
          />
        )}</Tab.Screen>
        <Tab.Screen name="Settings">{() => (
          <SettingsScreen categories={categories} updateCategory={updateCategory} bgColor={bgColor} setBgColor={setBgColor} />
        )}</Tab.Screen>
      </Tab.Navigator>
    </NavigationContainer>
  );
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

function Dropdown({ label, value, options, onSelect }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ flex: 1, marginHorizontal: 4 }}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TouchableOpacity style={styles.dropdown} onPress={() => setOpen(true)}>
        <Text>{value ?? '—'}</Text>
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

function HomeScreen({ scheduled, categories, bgColor }) {
  const sorted = [...scheduled].sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
  const now = new Date();

  const summary = {};
  let total = 0;
  scheduled.forEach(item => {
    const cat = categories.find(c => c.id === item.categoryId);
    const key = cat ? cat.name : 'Other';
    const mins = (item.hours || 0) * 60 + (item.minutes || 0);
    summary[key] = (summary[key] || 0) + mins;
    total += mins;
  });
  const openMinutes = Math.max(0, (DAY_END - DAY_START) - total);

  return (
    <ScrollView style={[styles.container, { backgroundColor: bgColor }]}>
      <Text style={styles.title}>Today</Text>
      <Text style={styles.subtitle}>{now.toLocaleDateString()} · {now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</Text>

      <View style={styles.summaryCard}>
        <Text style={styles.section}>Day summary</Text>
        {Object.entries(summary).map(([name, mins]) => (
          <Text key={name} style={styles.subtitle}>{name}: {(mins / 60).toFixed(1)}h</Text>
        ))}
        <Text style={styles.subtitle}>Open: {(openMinutes / 60).toFixed(1)}h</Text>
      </View>

      <Text style={styles.section}>Next up</Text>
      {sorted.slice(0, 3).map(item => (
        <View key={item.id} style={styles.card}>
          <Text style={styles.cardTitle}>{item.name}</Text>
          <Text style={styles.subtitle}>{item.time} · {item.noDuration ? 'No duration' : `${item.hours || 0}h ${item.minutes || 0}m`}</Text>
        </View>
      ))}
      {sorted.length === 0 && <Text style={styles.subtitle}>Nothing scheduled yet</Text>}
    </ScrollView>
  );
}

function DayScreen({ currentDate, changeDay, goToday, scheduled, addScheduled, updateScheduled, deleteScheduled, toggleDone, savedItems, holidays, recurring, addRecurring, categories, getCategory, bgColor }) {
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [hour, setHour] = useState(9);
  const [minute, setMinute] = useState(0);
  const [ampm, setAmpm] = useState('AM');
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(30);
  const [noDuration, setNoDuration] = useState(false);
  const [categoryId, setCategoryId] = useState(null);
  const [recur, setRecur] = useState('none');

  const key = dateKey(currentDate);
  const holiday = holidays[key];
  const dayRecurring = recurring.filter(r => {
    if (r.freq === 'annually') return r.month === currentDate.getMonth() + 1 && r.day === currentDate.getDate();
    if (r.freq === 'monthly') return r.day === currentDate.getDate();
    if (r.freq === 'weekly') return r.weekday === currentDate.getDay();
    if (r.freq === 'daily') return true;
    return false;
  });

  const sorted = [...scheduled].sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));

  const openEdit = (item) => {
    const t = parseTime(item.time);
    setEditingId(item.id);
    setName(item.name);
    setHour(t.hour); setMinute(t.minute); setAmpm(t.ampm);
    setHours(item.hours || 0); setMinutes(item.minutes || 0);
    setNoDuration(!!item.noDuration);
    setCategoryId(item.categoryId);
    setRecur('none');
    setShowAdd(true);
  };

  const saveItem = () => {
    if (!name.trim()) return;
    const time = formatTime(hour, minute, ampm);
    const item = { name: name.trim(), time, hours: noDuration ? 0 : hours, minutes: noDuration ? 0 : minutes, noDuration, categoryId };
    if (editingId) updateScheduled(editingId, item);
    else addScheduled(item);
    if (recur !== 'none' && !editingId) {
      addRecurring({ name: name.trim(), freq: recur, month: currentDate.getMonth() + 1, day: currentDate.getDate(), weekday: currentDate.getDay(), time, hours, minutes, noDuration, categoryId });
    }
    resetForm();
  };

  const resetForm = () => {
    setName(''); setHour(9); setMinute(0); setAmpm('AM'); setHours(0); setMinutes(30); setNoDuration(false); setCategoryId(null); setRecur('none'); setEditingId(null); setShowAdd(false);
  };

  const scheduleFromSaved = (item) => {
    setName(item.name); setHours(item.hours || 0); setMinutes(item.minutes || 30); setNoDuration(!!item.noDuration); setCategoryId(item.categoryId); setEditingId(null); setRecur('none'); setShowAdd(true);
  };

  const dayBlocks = [];
  let current = DAY_START;
  sorted.forEach(item => {
    const start = timeToMinutes(item.time);
    const dur = item.noDuration ? 15 : durationToMinutes(item.hours, item.minutes);
    if (start > current) dayBlocks.push({ type: 'open', start: current, end: start });
    dayBlocks.push({ type: 'item', item, start, end: start + dur });
    current = Math.max(current, start + dur);
  });
  if (current < DAY_END) dayBlocks.push({ type: 'open', start: current, end: DAY_END });

  const catOptions = categories.map(c => ({ label: c.name, value: c.id }));

  return (
    <ScrollView style={[styles.container, { backgroundColor: bgColor }]}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => changeDay(-1)} style={styles.navBtn}><Text style={styles.navBtnText}>‹</Text></TouchableOpacity>
        <Text style={styles.title}>{currentDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</Text>
        <TouchableOpacity onPress={() => changeDay(1)} style={styles.navBtn}><Text style={styles.navBtnText}>›</Text></TouchableOpacity>
      </View>
      <TouchableOpacity style={styles.todayBtn} onPress={goToday}><Text style={styles.todayText}>Today</Text></TouchableOpacity>

      {holiday && <View style={styles.holidayBanner}><Text style={styles.holidayText}>🎉 {holiday}</Text></View>}
      {dayRecurring.map(r => <View key={r.id} style={styles.holidayBanner}><Text style={styles.holidayText}>↻ {r.name}</Text></View>)}

      {dayBlocks.map((block, i) => {
        if (block.type === 'open') {
          const height = Math.max(40, ((block.end - block.start) / 60) * 50);
          return <View key={i} style={[styles.openBlock, { minHeight: height }]}><Text style={styles.openText}>{minutesToTime(block.start)} – {minutesToTime(block.end)}</Text></View>;
        }
        const item = block.item;
        const cat = getCategory(item.categoryId);
        const height = item.noDuration ? 50 : Math.max(60, (durationToMinutes(item.hours, item.minutes) / 60) * 70);
        return (
          <View key={item.id} style={[styles.block, { minHeight: height, backgroundColor: cat.color }]}>
            <TouchableOpacity onPress={() => toggleDone(item.id)} style={styles.check}><Text>{item.done ? '✓' : '○'}</Text></TouchableOpacity>
            <TouchableOpacity style={{ flex: 1 }} onPress={() => openEdit(item)}>
              <Text style={[styles.cardTitle, item.done && styles.doneText]}>{item.name}</Text>
              <Text style={styles.subtitle}>{item.time} · {item.noDuration ? 'No duration' : `${item.hours || 0}h ${item.minutes || 0}m`}</Text>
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
      </ScrollView>

      {!showAdd ? (
        <TouchableOpacity style={styles.button} onPress={() => { resetForm(); setShowAdd(true); }}>
          <Text style={styles.buttonText}>+ New</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.card}>
          <Text style={styles.section}>{editingId ? 'Edit item' : 'New item'}</Text>
          <Text style={styles.label}>Name</Text>
          <TextInput style={styles.input} placeholder="Name" value={name} onChangeText={setName} />

          <Text style={styles.label}>Time</Text>
          <View style={styles.row}>
            <Dropdown value={String(hour)} options={Array.from({length:12},(_,i)=>i+1).map(h=>({label:String(h),value:h}))} onSelect={o=>setHour(o.value)} />
            <Dropdown value={String(minute).padStart(2,'0')} options={MINUTES.map(m=>({label:String(m).padStart(2,'0'),value:m}))} onSelect={o=>setMinute(o.value)} />
            <Dropdown value={ampm} options={AMPM.map(a=>({label:a,value:a}))} onSelect={o=>setAmpm(o.value)} />
          </View>

          <View style={styles.row}>
            <TouchableOpacity style={[styles.checkBox, noDuration && styles.checkBoxOn]} onPress={() => setNoDuration(!noDuration)}>
              <Text>{noDuration ? '✓' : '○'} No duration</Text>
            </TouchableOpacity>
          </View>

          {!noDuration && (
            <>
              <Text style={styles.label}>Duration</Text>
              <View style={styles.row}>
                <Dropdown label="Hours" value={String(hours)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>setHours(o.value)} />
                <Dropdown label="Minutes" value={String(minutes)} options={MINUTES.map(m=>({label:String(m),value:m}))} onSelect={o=>setMinutes(o.value)} />
              </View>
            </>
          )}

          <Dropdown label="Category" value={getCategory(categoryId).name} options={catOptions} onSelect={o=>setCategoryId(o.value)} />
          {!editingId && <Dropdown label="Make recurring?" value={recur} options={RECUR_OPTIONS.map(o=>({label:o,value:o}))} onSelect={o=>setRecur(o.value)} />}

          <TouchableOpacity style={styles.button} onPress={saveItem}><Text style={styles.buttonText}>{editingId ? 'Update' : 'Add to day'}</Text></TouchableOpacity>
          <TouchableOpacity onPress={resetForm}><Text style={styles.subtitle}>Cancel</Text></TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

function CalendarScreen({ currentDate, setCurrentDate, scheduled, holidays, recurring, bgColor }) {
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
    return scheduled.some(s => s.dateKey === k) || holidays[k];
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
        <View style={styles.card}>
          <Text style={styles.label}>Year</Text>
          <TextInput style={styles.input} value={jumpYear} onChangeText={setJumpYear} keyboardType="numeric" />
          <Dropdown label="Month" value={MONTHS[jumpMonth]} options={MONTHS.map((m,i)=>({label:m,value:i}))} onSelect={o=>setJumpMonth(o.value)} />
          <TouchableOpacity style={styles.button} onPress={jumpTo}><Text style={styles.buttonText}>Go</Text></TouchableOpacity>
        </View>
      )}
      <View style={styles.calendarGrid}>
        {['S','M','T','W','T','F','S'].map(d => <Text key={d} style={styles.calHeader}>{d}</Text>)}
        {cells.map((day, i) => (
          <TouchableOpacity key={i} style={[styles.calCell, isSelected(day) && styles.selectedDay, isToday(day) && !isSelected(day) && styles.todayDay]} onPress={() => day && setCurrentDate(new Date(year, month, day))}>
            <Text style={[styles.calDay, isSelected(day) && styles.selectedDayText]}>{day || ''}</Text>
            {day && hasItems(day) && <View style={styles.dot} />}
          </TouchableOpacity>
        ))}
      </View>
      <Text style={styles.subtitle}>Tap a day to open it. Tap the month name to jump.</Text>
    </ScrollView>
  );
}

function ProjectsScreen({ projects, setProjects, bgColor }) {
  const addProject = () => {
    if (projects.length >= 3) { Alert.alert('Limit reached', 'You can have up to 3 active projects.'); return; }
    setProjects([...projects, { id: Date.now(), name: 'New project', completed: false, segments: [] }]);
  };
  return (
    <ScrollView style={[styles.container, { backgroundColor: bgColor }]}>
      <Text style={styles.title}>Projects</Text>
      {projects.map(p => (
        <View key={p.id} style={styles.card}>
          <Text style={styles.cardTitle}>{p.name}{p.completed ? ' ✓' : ''}</Text>
          <Text style={styles.subtitle}>{(p.segments || []).filter(s => s.done).length} / {(p.segments || []).length} steps</Text>
        </View>
      ))}
      {projects.length < 3 && <TouchableOpacity style={styles.button} onPress={addProject}><Text style={styles.buttonText}>+ New project</Text></TouchableOpacity>}
    </ScrollView>
  );
}

function SavedScreen({ savedItems, addSaved, updateSaved, deleteSaved, recurring, addRecurring, updateRecurring, deleteRecurring, categories, getCategory, bgColor }) {
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(30);
  const [noDuration, setNoDuration] = useState(false);
  const [categoryId, setCategoryId] = useState(null);
  const [showRecurForm, setShowRecurForm] = useState(false);
  const [rName, setRName] = useState('');
  const [rFreq, setRFreq] = useState('annually');
  const [rMonth, setRMonth] = useState(0);
  const [rDay, setRDay] = useState(1);
  const [editingRecurId, setEditingRecurId] = useState(null);

  const daysInSelectedMonth = new Date(2026, rMonth + 1, 0).getDate();
  const dayOptions = Array.from({ length: daysInSelectedMonth }, (_, i) => i + 1);
  const catOptions = categories.map(c => ({ label: c.name, value: c.id }));

  const openEdit = (item) => {
    setEditingId(item.id); setName(item.name); setHours(item.hours || 0); setMinutes(item.minutes || 0); setNoDuration(!!item.noDuration); setCategoryId(item.categoryId);
  };

  const save = () => {
    if (!name.trim()) return;
    const item = { name: name.trim(), hours: noDuration ? 0 : hours, minutes: noDuration ? 0 : minutes, noDuration, categoryId };
    if (editingId) updateSaved(editingId, item);
    else addSaved(item);
    setEditingId(null); setName(''); setCategoryId(null);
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
          <View style={styles.card}>
            <TouchableOpacity style={{ flex: 1 }} onPress={() => openEdit(item)}>
              <Text style={styles.cardTitle}>{item.name}</Text>
              <Text style={styles.subtitle}>{item.noDuration ? 'No duration' : `${item.hours || 0}h ${item.minutes || 0}m`} · {getCategory(item.categoryId).name}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => deleteSaved(item.id)}><Text style={{ color: '#C97B7B' }}>✕</Text></TouchableOpacity>
          </View>
          {editingId === item.id && (
            <View style={styles.card}>
              <Text style={styles.label}>Name</Text>
              <TextInput style={styles.input} value={name} onChangeText={setName} />
              <View style={styles.row}>
                <TouchableOpacity style={[styles.checkBox, noDuration && styles.checkBoxOn]} onPress={() => setNoDuration(!noDuration)}>
                  <Text>{noDuration ? '✓' : '○'} No duration</Text>
                </TouchableOpacity>
              </View>
              {!noDuration && (
                <View style={styles.row}>
                  <Dropdown label="Hours" value={String(hours)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>setHours(o.value)} />
                  <Dropdown label="Minutes" value={String(minutes)} options={MINUTES.map(m=>({label:String(m),value:m}))} onSelect={o=>setMinutes(o.value)} />
                </View>
              )}
              <Dropdown label="Category" value={getCategory(categoryId).name} options={catOptions} onSelect={o=>setCategoryId(o.value)} />
              <TouchableOpacity style={styles.button} onPress={save}><Text style={styles.buttonText}>Update</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setEditingId(null)}><Text style={styles.subtitle}>Cancel</Text></TouchableOpacity>
            </View>
          )}
        </View>
      ))}

      {editingId === null && (
        <View style={styles.card}>
          <Text style={styles.section}>New saved item</Text>
          <Text style={styles.label}>Name</Text>
          <TextInput style={styles.input} placeholder="Name" value={name} onChangeText={setName} />
          <View style={styles.row}>
            <TouchableOpacity style={[styles.checkBox, noDuration && styles.checkBoxOn]} onPress={() => setNoDuration(!noDuration)}>
              <Text>{noDuration ? '✓' : '○'} No duration</Text>
            </TouchableOpacity>
          </View>
          {!noDuration && (
            <View style={styles.row}>
              <Dropdown label="Hours" value={String(hours)} options={HOURS.map(h=>({label:String(h),value:h}))} onSelect={o=>setHours(o.value)} />
              <Dropdown label="Minutes" value={String(minutes)} options={MINUTES.map(m=>({label:String(m),value:m}))} onSelect={o=>setMinutes(o.value)} />
            </View>
          )}
          <Dropdown label="Category" value={getCategory(categoryId).name} options={catOptions} onSelect={o=>setCategoryId(o.value)} />
          <TouchableOpacity style={styles.button} onPress={save}><Text style={styles.buttonText}>Add</Text></TouchableOpacity>
        </View>
      )}

      <Text style={styles.section}>Recurring</Text>
      {recurring.map(r => (
        <View key={r.id} style={styles.card}>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => openRecurEdit(r)}>
            <Text style={styles.cardTitle}>{r.name}</Text>
            <Text style={styles.subtitle}>{r.freq}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => deleteRecurring(r.id)}><Text style={{ color: '#C97B7B' }}>✕</Text></TouchableOpacity>
        </View>
      ))}

      {!showRecurForm ? (
        <TouchableOpacity style={styles.button} onPress={() => { setEditingRecurId(null); setShowRecurForm(true); }}>
          <Text style={styles.buttonText}>+ Add recurring</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.card}>
          <Text style={styles.label}>Name</Text>
          <TextInput style={styles.input} placeholder="Name" value={rName} onChangeText={setRName} />
          <Dropdown label="Repeats" value={rFreq} options={RECUR_OPTIONS.filter(o=>o!=='none').map(o=>({label:o,value:o}))} onSelect={o=>setRFreq(o.value)} />
          {(rFreq === 'annually' || rFreq === 'monthly') && (
            <>
              {rFreq === 'annually' && <Dropdown label="Month" value={MONTHS[rMonth]} options={MONTHS.map((m,i)=>({label:m,value:i}))} onSelect={o=>setRMonth(o.value)} />}
              <Dropdown label="Day" value={String(rDay)} options={dayOptions.map(d=>({label:String(d),value:d}))} onSelect={o=>setRDay(o.value)} />
            </>
          )}
          <TouchableOpacity style={styles.button} onPress={saveRecurring}><Text style={styles.buttonText}>Save</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setShowRecurForm(false)}><Text style={styles.subtitle}>Cancel</Text></TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

function SettingsScreen({ categories, updateCategory, bgColor, setBgColor }) {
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
      <Text style={styles.subtitle}>Customize categories and background.</Text>

      <Text style={styles.section}>Background</Text>
      <View style={styles.palette}>
        {PASTEL_PALETTE.map(c => (
          <TouchableOpacity key={c} style={[styles.swatch, { backgroundColor: c }, bgColor === c && styles.selectedSwatch]} onPress={() => setBgColor(c)} />
        ))}
      </View>

      <Text style={styles.section}>Categories</Text>
      {categories.map(cat => (
        <View key={cat.id}>
          <TouchableOpacity style={styles.card} onPress={() => openEdit(cat)}>
            <View style={[styles.colorDot, { backgroundColor: cat.color }]} />
            <Text style={styles.cardTitle}>{cat.name}</Text>
          </TouchableOpacity>
          {editingId === cat.id && (
            <View style={styles.card}>
              <Text style={styles.label}>Name</Text>
              <TextInput style={styles.input} value={name} onChangeText={setName} />
              <Text style={styles.label}>Color</Text>
              <View style={styles.palette}>
                {PASTEL_PALETTE.map(c => (
                  <TouchableOpacity key={c} style={[styles.swatch, { backgroundColor: c }, color === c && styles.selectedSwatch]} onPress={() => setColor(c)} />
                ))}
              </View>
              <TouchableOpacity style={styles.button} onPress={save}><Text style={styles.buttonText}>Save</Text></TouchableOpacity>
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
  card: { backgroundColor: '#FFFFFF', padding: 16, borderRadius: 16, marginBottom: 12, flexDirection: 'row', alignItems: 'center' },
  cardTitle: { fontWeight: '600', fontSize: 16, marginBottom: 4 },
  summaryCard: { backgroundColor: 'white', padding: 16, borderRadius: 16, marginBottom: 16 },
  block: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, marginBottom: 8 },
  openBlock: { backgroundColor: '#F5F0EB', borderRadius: 12, marginBottom: 8, justifyContent: 'center', paddingLeft: 16, borderWidth: 1, borderColor: '#E0D6CE', borderStyle: 'dashed' },
  openText: { color: '#6B5E58', fontSize: 13 },
  check: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  deleteBtn: { padding: 8 },
  doneText: { textDecorationLine: 'line-through', color: '#6B5E58' },
  button: { backgroundColor: '#F4C7C3', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 12 },
  buttonText: { color: 'white', fontWeight: '600' },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  navBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' },
  navBtnText: { fontSize: 24, color: '#3A3330' },
  todayBtn: { alignSelf: 'center', backgroundColor: 'white', paddingHorizontal: 16, paddingVertical: 6, borderRadius: 16, marginBottom: 12 },
  todayText: { color: '#C97B7B', fontWeight: '600' },
  input: { backgroundColor: '#F5F0EB', padding: 12, borderRadius: 8, marginBottom: 8 },
  dropdown: { backgroundColor: '#F5F0EB', padding: 12, borderRadius: 8, flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  checkBox: { padding: 10, borderRadius: 8, backgroundColor: '#F5F0EB', marginVertical: 8 },
  checkBoxOn: { backgroundColor: '#E8F0E8' },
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
  selectedDay: { backgroundColor: '#F4C7C3', borderRadius: 20 },
  selectedDayText: { color: 'white', fontWeight: '600' },
  todayDay: { borderWidth: 2, borderColor: '#C97B7B', borderRadius: 20 },
  calDay: { fontSize: 14 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#C97B7B', marginTop: 2 },
  colorDot: { width: 20, height: 20, borderRadius: 10, marginRight: 12 },
  palette: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
  swatch: { width: 36, height: 36, borderRadius: 18, margin: 4 },
  selectedSwatch: { borderWidth: 3, borderColor: '#3A3330' }
});
