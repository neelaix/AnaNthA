import 'dart:async';
import 'dart:convert';
import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:crypto/crypto.dart';
import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:hive_flutter/hive_flutter.dart';
import 'package:uuid/uuid.dart';

const convexUrl = String.fromEnvironment(
  'CONVEX_URL',
  defaultValue: 'https://exciting-salmon-603.convex.cloud',
);

String get platformName {
  if (kIsWeb) return 'web';
  if (defaultTargetPlatform == TargetPlatform.android) return 'android';
  if (defaultTargetPlatform == TargetPlatform.iOS) return 'ios';
  return 'web';
}

class Identity {
  Identity({required this.workspaceId, required this.deviceId, required this.token, required this.deviceName});
  final String workspaceId;
  final String deviceId;
  final String token;
  final String deviceName;

  Map<String, dynamic> get auth => {
        'workspaceId': workspaceId,
        'deviceId': deviceId,
        'token': token,
      };
}

class ConvexApi {
  ConvexApi() : _dio = Dio(BaseOptions(baseUrl: convexUrl, connectTimeout: const Duration(seconds: 20), receiveTimeout: const Duration(seconds: 20)));
  final Dio _dio;

  Future<dynamic> _call(String kind, String path, Map<String, dynamic> args) async {
    final response = await _dio.post('/api/$kind', data: {'path': path, 'args': args, 'format': 'json', 'version': 1});
    final body = response.data;
    if (body is Map && body['status'] == 'success') return body['value'];
    final message = body is Map ? (body['errorMessage'] ?? body['error'] ?? 'Request failed') : 'Request failed';
    throw Exception(message);
  }

  Future<dynamic> query(String path, Map<String, dynamic> args) => _call('query', path, args);
  Future<dynamic> mutation(String path, Map<String, dynamic> args) => _call('mutation', path, args);
  Future<dynamic> action(String path, Map<String, dynamic> args) => _call('action', path, args);
}

class Task {
  Task({
    required this.taskId,
    required this.title,
    this.description,
    this.notes,
    this.priority = 'medium',
    this.categoryId = 'personal',
    this.tags = const [],
    this.deadline,
    this.completed = false,
    this.completedAt,
    this.reminder,
    this.recurrence,
    this.deletedAt,
    this.updatedAt = 0,
    this.seq = 0,
  });

  final String taskId;
  String title;
  String? description;
  String? notes;
  String priority;
  String categoryId;
  List<String> tags;
  DateTime? deadline;
  bool completed;
  DateTime? completedAt;
  Map<String, dynamic>? reminder;
  Map<String, dynamic>? recurrence;
  DateTime? deletedAt;
  int updatedAt;
  int seq;

  factory Task.fromMap(Map<String, dynamic> map) => Task(
        taskId: map['taskId'] as String,
        title: map['title'] as String? ?? 'Untitled',
        description: map['description'] as String?,
        notes: map['notes'] as String?,
        priority: map['priority'] as String? ?? 'medium',
        categoryId: map['categoryId'] as String? ?? 'personal',
        tags: (map['tags'] as List?)?.map((e) => e.toString()).toList() ?? const [],
        deadline: map['deadline'] == null ? null : DateTime.fromMillisecondsSinceEpoch((map['deadline'] as num).toInt()),
        completed: map['completed'] as bool? ?? false,
        completedAt: map['completedAt'] == null ? null : DateTime.fromMillisecondsSinceEpoch((map['completedAt'] as num).toInt()),
        reminder: (map['reminder'] as Map?)?.cast<String, dynamic>(),
        recurrence: (map['recurrence'] as Map?)?.cast<String, dynamic>(),
        deletedAt: map['deletedAt'] == null ? null : DateTime.fromMillisecondsSinceEpoch((map['deletedAt'] as num).toInt()),
        updatedAt: (map['updatedAt'] as num?)?.toInt() ?? 0,
        seq: (map['seq'] as num?)?.toInt() ?? 0,
      );

  Map<String, dynamic> toMap() => {
        'taskId': taskId,
        'title': title,
        'description': description,
        'notes': notes,
        'priority': priority,
        'categoryId': categoryId,
        'tags': tags,
        'deadline': deadline?.millisecondsSinceEpoch,
        'completed': completed,
        'completedAt': completedAt?.millisecondsSinceEpoch,
        'reminder': reminder,
        'recurrence': recurrence,
        'deletedAt': deletedAt?.millisecondsSinceEpoch,
        'updatedAt': updatedAt,
        'seq': seq,
      };

  Map<String, dynamic> serverPayload() {
    final map = <String, dynamic>{
      'taskId': taskId,
      'title': title,
      'priority': priority,
      'categoryId': categoryId,
      'tags': tags,
      'completed': completed,
    };
    if (description != null && description!.isNotEmpty) map['description'] = description;
    if (notes != null && notes!.isNotEmpty) map['notes'] = notes;
    if (deadline != null) map['deadline'] = deadline!.millisecondsSinceEpoch;
    if (completedAt != null) map['completedAt'] = completedAt!.millisecondsSinceEpoch;
    if (reminder != null) map['reminder'] = reminder;
    if (recurrence != null) map['recurrence'] = recurrence;
    return map;
  }

  Task copyWith({
    String? title,
    String? description,
    String? priority,
    String? categoryId,
    DateTime? deadline,
    bool? completed,
    DateTime? completedAt,
    Map<String, dynamic>? reminder,
    bool clearCompletedAt = false,
  }) =>
      Task(
        taskId: taskId,
        title: title ?? this.title,
        description: description ?? this.description,
        notes: notes,
        priority: priority ?? this.priority,
        categoryId: categoryId ?? this.categoryId,
        tags: tags,
        deadline: deadline ?? this.deadline,
        completed: completed ?? this.completed,
        completedAt: clearCompletedAt ? null : (completedAt ?? this.completedAt),
        reminder: reminder ?? this.reminder,
        recurrence: recurrence,
        updatedAt: updatedAt,
        seq: seq,
      );
}

class CalendarEvent {
  CalendarEvent({
    required this.eventId,
    required this.title,
    this.description,
    required this.startAt,
    this.endAt,
    this.allDay = false,
    this.location,
    this.color,
    this.updatedAt = 0,
    this.seq = 0,
  });

  final String eventId;
  String title;
  String? description;
  DateTime startAt;
  DateTime? endAt;
  bool allDay;
  String? location;
  String? color;
  int updatedAt;
  int seq;

  factory CalendarEvent.fromMap(Map<String, dynamic> map) => CalendarEvent(
        eventId: map['eventId'] as String,
        title: map['title'] as String? ?? 'Untitled',
        description: map['description'] as String?,
        startAt: DateTime.fromMillisecondsSinceEpoch((map['startAt'] as num).toInt()),
        endAt: map['endAt'] == null
            ? null
            : DateTime.fromMillisecondsSinceEpoch((map['endAt'] as num).toInt()),
        allDay: map['allDay'] as bool? ?? false,
        location: map['location'] as String?,
        color: map['color'] as String?,
        updatedAt: (map['updatedAt'] as num?)?.toInt() ?? 0,
        seq: (map['seq'] as num?)?.toInt() ?? 0,
      );

  Map<String, dynamic> toMap() => {
        'eventId': eventId,
        'title': title,
        'description': description,
        'startAt': startAt.millisecondsSinceEpoch,
        'endAt': endAt?.millisecondsSinceEpoch,
        'allDay': allDay,
        'location': location,
        'color': color,
        'updatedAt': updatedAt,
        'seq': seq,
      };

  Map<String, dynamic> serverPayload() => {
        'eventId': eventId,
        'title': title,
        if (description != null && description!.isNotEmpty) 'description': description,
        'startAt': startAt.millisecondsSinceEpoch,
        if (endAt != null) 'endAt': endAt!.millisecondsSinceEpoch,
        'allDay': allDay,
        if (location != null && location!.isNotEmpty) 'location': location,
        if (color != null) 'color': color,
        'clientUpdatedAt': DateTime.now().millisecondsSinceEpoch,
      };
}

class Category {
  Category({required this.categoryId, required this.name, required this.color, this.icon, this.isCustom = false});
  final String categoryId;
  final String name;
  final String color;
  final String? icon;
  final bool isCustom;

  factory Category.fromMap(Map<String, dynamic> map) => Category(
        categoryId: map['categoryId'] as String,
        name: map['name'] as String? ?? 'Category',
        color: map['color'] as String? ?? '#9d88ff',
        icon: map['icon'] as String?,
        isCustom: map['isCustom'] as bool? ?? false,
      );

  Map<String, dynamic> toMap() => {
        'categoryId': categoryId,
        'name': name,
        'color': color,
        'icon': icon,
        'isCustom': isCustom,
      };
}

class FestivalItem {
  FestivalItem({required this.id, required this.name, required this.type, required this.holidayType, required this.date, this.religion});
  final String id;
  final String name;
  final String type;
  final String holidayType;
  final DateTime date;
  final String? religion;

  factory FestivalItem.fromMap(Map<String, dynamic> map) {
    final parts = (map['date'] as String).split('-').map(int.parse).toList();
    return FestivalItem(
      id: map['id'] as String,
      name: map['name'] as String,
      type: map['type'] as String? ?? 'observance',
      holidayType: map['holidayType'] as String? ?? 'observance',
      date: DateTime(parts[0], parts[1], parts[2]),
      religion: map['religion'] as String?,
    );
  }

  Map<String, dynamic> toMap() => {
        'id': id,
        'name': name,
        'type': type,
        'holidayType': holidayType,
        'date': '${date.year.toString().padLeft(4, '0')}-${date.month.toString().padLeft(2, '0')}-${date.day.toString().padLeft(2, '0')}',
        'religion': religion,
      };
}

class FocusSession {
  FocusSession({required this.sessionId, required this.kind, required this.startedAt, required this.plannedMinutes, required this.completed, this.taskId});
  final String sessionId;
  final String kind;
  final DateTime startedAt;
  final int plannedMinutes;
  final bool completed;
  final String? taskId;

  factory FocusSession.fromMap(Map<String, dynamic> map) => FocusSession(
        sessionId: map['sessionId'] as String,
        kind: map['kind'] as String? ?? 'focus',
        startedAt: DateTime.fromMillisecondsSinceEpoch((map['startedAt'] as num).toInt()),
        plannedMinutes: (map['plannedMinutes'] as num?)?.toInt() ?? 0,
        completed: map['completed'] as bool? ?? false,
        taskId: map['taskId'] as String?,
      );

  Map<String, dynamic> toMap() => {
        'sessionId': sessionId,
        'kind': kind,
        'startedAt': startedAt.millisecondsSinceEpoch,
        'plannedMinutes': plannedMinutes,
        'completed': completed,
        'taskId': taskId,
      };
}

class ReminderItem {
  ReminderItem({required this.reminderId, required this.taskId, required this.title, required this.fireAt});
  final String reminderId;
  final String taskId;
  final String title;
  final DateTime fireAt;

  factory ReminderItem.fromMap(Map<String, dynamic> map) => ReminderItem(
        reminderId: map['reminderId'] as String,
        taskId: map['taskId'] as String? ?? '',
        title: map['title'] as String? ?? 'Reminder',
        fireAt: DateTime.fromMillisecondsSinceEpoch((map['fireAt'] as num).toInt()),
      );

  Map<String, dynamic> toMap() => {
        'reminderId': reminderId,
        'taskId': taskId,
        'title': title,
        'fireAt': fireAt.millisecondsSinceEpoch,
      };
}

class AppState {
  AppState({
    this.identity,
    this.tasks = const [],
    this.events = const [],
    this.categories = const [],
    this.festivals = const [],
    this.focusSessions = const [],
    this.reminders = const [],
    this.preferences = const {},
    this.online = true,
    this.busy = false,
    this.syncing = false,
    this.pendingOps = 0,
    this.lastSyncedAt,
    this.error,
    this.ready = false,
  });

  final Identity? identity;
  final List<Task> tasks;
  final List<CalendarEvent> events;
  final List<Category> categories;
  final List<FestivalItem> festivals;
  final List<FocusSession> focusSessions;
  final List<ReminderItem> reminders;
  final Map<String, dynamic> preferences;
  final bool online;
  final bool busy;
  final bool syncing;
  final int pendingOps;
  final DateTime? lastSyncedAt;
  final String? error;
  final bool ready;

  AppState copyWith({
    Identity? identity,
    List<Task>? tasks,
    List<CalendarEvent>? events,
    List<Category>? categories,
    List<FestivalItem>? festivals,
    List<FocusSession>? focusSessions,
    List<ReminderItem>? reminders,
    Map<String, dynamic>? preferences,
    bool? online,
    bool? busy,
    bool? syncing,
    int? pendingOps,
    DateTime? lastSyncedAt,
    String? error,
    bool? ready,
    bool clearError = false,
  }) =>
      AppState(
        identity: identity ?? this.identity,
        tasks: tasks ?? this.tasks,
        events: events ?? this.events,
        categories: categories ?? this.categories,
        festivals: festivals ?? this.festivals,
        focusSessions: focusSessions ?? this.focusSessions,
        reminders: reminders ?? this.reminders,
        preferences: preferences ?? this.preferences,
        online: online ?? this.online,
        busy: busy ?? this.busy,
        syncing: syncing ?? this.syncing,
        pendingOps: pendingOps ?? this.pendingOps,
        lastSyncedAt: lastSyncedAt ?? this.lastSyncedAt,
        error: clearError ? null : (error ?? this.error),
        ready: ready ?? this.ready,
      );
}

class AppController extends StateNotifier<AppState> {
  AppController(this.api, this.secure, this.local, this.meta) : super(AppState()) {
    _watchConnectivity();
  }

  final ConvexApi api;
  final FlutterSecureStorage secure;
  final Box local;
  final Box meta;

  Timer? _pollTimer;
  bool _refreshing = false;

  List<T> _loadList<T>(String key, T Function(Map<String, dynamic>) fromMap) {
    final raw = meta.get(key);
    if (raw is! List) return <T>[];
    try {
      return raw.map((e) => fromMap((e as Map).cast<String, dynamic>())).toList();
    } catch (_) {
      return <T>[];
    }
  }

  Future<void> init() async {
    final identity = await _readIdentity();
    final cachedTasks = local.values.map((e) => Task.fromMap((e as Map).cast<String, dynamic>())).toList();
    state = state.copyWith(
      identity: identity,
      tasks: cachedTasks,
      events: _loadList('events', CalendarEvent.fromMap),
      categories: _loadList('categories', Category.fromMap),
      festivals: _loadList('festivals', FestivalItem.fromMap),
      focusSessions: _loadList('focusSessions', FocusSession.fromMap),
      reminders: _loadList('reminders', ReminderItem.fromMap),
      ready: true,
    );
    if (identity == null) return;
    await refresh();
    _startPolling();
  }

  void _startPolling() {
    _pollTimer?.cancel();
    if (state.identity == null) return;
    _pollTimer = Timer.periodic(const Duration(seconds: 3), (_) {
      if (state.online && !_refreshing && state.identity != null) {
        refresh();
      }
    });
  }

  @override
  void dispose() {
    _pollTimer?.cancel();
    super.dispose();
  }

  void _watchConnectivity() {
    Connectivity().onConnectivityChanged.listen((result) {
      final online = result.any((item) => item != ConnectivityResult.none);
      state = state.copyWith(online: online);
      if (online) refresh();
    });
  }

  Future<Identity?> _readIdentity() async {
    final workspaceId = await secure.read(key: 'workspaceId');
    final deviceId = await secure.read(key: 'deviceId');
    final token = await secure.read(key: 'token');
    if (workspaceId == null || deviceId == null || token == null) return null;
    return Identity(
      workspaceId: workspaceId,
      deviceId: deviceId,
      token: token,
      deviceName: await secure.read(key: 'deviceName') ?? 'This device',
    );
  }

  Future<void> _saveIdentity(Identity identity) async {
    await secure.write(key: 'workspaceId', value: identity.workspaceId);
    await secure.write(key: 'deviceId', value: identity.deviceId);
    await secure.write(key: 'token', value: identity.token);
    await secure.write(key: 'deviceName', value: identity.deviceName);
  }

  String _deviceName() {
    if (kIsWeb) return 'Web browser';
    return '${defaultTargetPlatform.name} device';
  }

  Future<String?> createWorkspace() async {
    state = state.copyWith(busy: true, clearError: true);
    try {
      final deviceId = const Uuid().v4();
      final token = const Uuid().v4().replaceAll('-', '') + const Uuid().v4().replaceAll('-', '');
      final tokenHash = sha256.convert(utf8.encode(token)).toString();
      final result = await api.mutation('workspaces:create', {
        'deviceId': deviceId,
        'deviceName': _deviceName(),
        'tokenHash': tokenHash,
        'userAgent': 'Flutter $platformName',
        'platform': platformName,
      });
      final identity = Identity(
        workspaceId: result['workspaceId'] as String,
        deviceId: deviceId,
        token: token,
        deviceName: _deviceName(),
      );
      await _saveIdentity(identity);
      state = state.copyWith(identity: identity, busy: false, ready: true);
      await refresh();
      return result['pairCode'] as String?;
    } catch (error) {
      state = state.copyWith(busy: false, error: error.toString());
      return null;
    }
  }

  Future<bool> joinWorkspace(String code) async {
    state = state.copyWith(busy: true, clearError: true);
    try {
      final deviceId = const Uuid().v4();
      final token = const Uuid().v4().replaceAll('-', '') + const Uuid().v4().replaceAll('-', '');
      final tokenHash = sha256.convert(utf8.encode(token)).toString();
      final result = await api.mutation('workspaces:join', {
        'pairCode': code.trim().toUpperCase(),
        'deviceId': deviceId,
        'deviceName': _deviceName(),
        'tokenHash': tokenHash,
        'userAgent': 'Flutter $platformName',
        'platform': platformName,
      });
      final identity = Identity(
        workspaceId: result['workspaceId'] as String,
        deviceId: deviceId,
        token: token,
        deviceName: _deviceName(),
      );
      await _saveIdentity(identity);
      state = state.copyWith(identity: identity, busy: false, ready: true, clearError: true);
      await refresh();
      return true;
    } catch (error) {
      state = state.copyWith(busy: false, error: error.toString());
      return false;
    }
  }

  Future<String?> pairingCode() async {
    final identity = state.identity;
    if (identity == null) return null;
    try {
      final result = await api.mutation('workspaces:refreshPairCode', identity.auth);
      return result['pairCode'] as String?;
    } catch (error) {
      state = state.copyWith(error: error.toString());
      return null;
    }
  }

  Future<void> refresh() async {
    final identity = state.identity;
    if (identity == null || _refreshing) return;
    _refreshing = true;
    state = state.copyWith(syncing: true);
    try {
      await _flushOutbox();
      final cursor = (meta.get('cursor') as num?)?.toInt() ?? 0;
      var next = cursor;
      var hasMore = true;
      final merged = {for (final task in state.tasks) task.taskId: task};
      final mergedEvents = {for (final event in state.events) event.eventId: event};
      final mergedCategories = {for (final category in state.categories) category.categoryId: category};
      var guard = 0;
      while (hasMore && guard < 20) {
        guard += 1;
        final result = await api.query('sync:pull', {...identity.auth, 'cursor': next, 'limit': 100});
        for (final raw in ((result['tasks'] as List?) ?? const [])) {
          final task = Task.fromMap((raw as Map).cast<String, dynamic>());
          if (task.deletedAt != null) {
            merged.remove(task.taskId);
          } else {
            merged[task.taskId] = task;
          }
        }
        for (final raw in ((result['events'] as List?) ?? const [])) {
          final map = (raw as Map).cast<String, dynamic>();
          final event = CalendarEvent.fromMap(map);
          if (map['deletedAt'] != null) {
            mergedEvents.remove(event.eventId);
          } else {
            mergedEvents[event.eventId] = event;
          }
        }
        for (final raw in ((result['categories'] as List?) ?? const [])) {
          final map = (raw as Map).cast<String, dynamic>();
          final category = Category.fromMap(map);
          if (map['deletedAt'] != null) {
            mergedCategories.remove(category.categoryId);
          } else {
            mergedCategories[category.categoryId] = category;
          }
        }
        next = (result['cursor'] as num).toInt();
        hasMore = result['hasMore'] as bool? ?? false;
      }
      meta.put('cursor', next);

      final prefsRaw = await api.query('preferences:get', identity.auth);
      final prefs = (prefsRaw as Map).cast<String, dynamic>();

      List<FocusSession> focusSessions = state.focusSessions;
      try {
        final raw = await api.query('focus:list', {...identity.auth, 'limit': 200});
        focusSessions = (raw as List).map((e) => FocusSession.fromMap((e as Map).cast<String, dynamic>())).toList();
      } catch (_) {}

      List<ReminderItem> reminders = state.reminders;
      try {
        final raw = await api.query('reminders:list', {...identity.auth, 'limit': 200});
        reminders = (raw as List).map((e) => ReminderItem.fromMap((e as Map).cast<String, dynamic>())).toList();
      } catch (_) {}

      List<FestivalItem> festivals = state.festivals;
      try {
        final region = prefs['festivalRegion'] as String?;
        final year = DateTime.now().year;
        final years = [year, year + 1];
        final collected = <FestivalItem>[];
        for (final y in years) {
          final args = <String, dynamic>{'year': y};
          if (region != null && region.isNotEmpty) args['region'] = region;
          final raw = await api.query('festivals:list', args);
          for (final item in ((raw as Map)['festivals'] as List? ?? const [])) {
            collected.add(FestivalItem.fromMap((item as Map).cast<String, dynamic>()));
          }
        }
        festivals = collected;
      } catch (_) {}

      final tasks = merged.values.toList()
        ..sort((a, b) => (a.deadline ?? DateTime(2100)).compareTo(b.deadline ?? DateTime(2100)));
      final events = mergedEvents.values.toList()..sort((a, b) => a.startAt.compareTo(b.startAt));
      state = state.copyWith(
        tasks: tasks,
        events: events,
        categories: mergedCategories.values.toList(),
        festivals: festivals,
        focusSessions: focusSessions,
        reminders: reminders,
        preferences: prefs,
        online: true,
        syncing: false,
        pendingOps: (meta.get('outbox') as List?)?.length ?? 0,
        lastSyncedAt: DateTime.now(),
        clearError: true,
      );
      await _persist(tasks);
      await meta.put('events', events.map((e) => e.toMap()).toList());
      await meta.put('categories', mergedCategories.values.map((c) => c.toMap()).toList());
      await meta.put('festivals', festivals.map((f) => f.toMap()).toList());
      await meta.put('focusSessions', focusSessions.map((f) => f.toMap()).toList());
      await meta.put('reminders', reminders.map((r) => r.toMap()).toList());
    } catch (error) {
      state = state.copyWith(online: false, syncing: false, error: error.toString());
    } finally {
      _refreshing = false;
    }
  }

  Future<void> _persist(List<Task> tasks) async {
    await local.clear();
    for (final task in tasks) {
      await local.put(task.taskId, task.toMap());
    }
  }

  Future<void> _enqueue(String path, Map<String, dynamic> args) async {
    final outbox = (meta.get('outbox') as List?)?.cast<Map>() ?? [];
    outbox.add({'path': path, 'args': args});
    await meta.put('outbox', outbox);
    state = state.copyWith(pendingOps: outbox.length);
  }

  Future<void> _flushOutbox() async {
    final identity = state.identity;
    if (identity == null) return;
    final outbox = (meta.get('outbox') as List?)?.cast<Map>() ?? [];
    if (outbox.isEmpty) return;
    final remaining = <Map>[];
    for (final item in outbox) {
      try {
        await api.mutation(item['path'] as String, {...identity.auth, ...(item['args'] as Map).cast<String, dynamic>()});
      } catch (_) {
        remaining.add(item);
      }
    }
    await meta.put('outbox', remaining);
    state = state.copyWith(pendingOps: remaining.length);
  }

  Future<void> saveTask(Task task) async {
    final identity = state.identity;
    if (identity == null) return;
    final exists = state.tasks.any((item) => item.taskId == task.taskId);
    final next = [...state.tasks];
    if (exists) {
      next[next.indexWhere((item) => item.taskId == task.taskId)] = task;
    } else {
      next.add(task);
    }
    state = state.copyWith(tasks: next);
    await _persist(next);
    final payload = task.serverPayload();
    payload['timezone'] = DateTime.now().timeZoneName;
    payload['clientUpdatedAt'] = DateTime.now().millisecondsSinceEpoch;
    try {
      await api.mutation('tasks:upsert', {...identity.auth, 'task': payload});
    } catch (_) {
      await _enqueue('tasks:upsert', {'task': payload});
    }
  }

  Future<void> toggleTask(Task task) async {
    final identity = state.identity;
    if (identity == null) return;
    final updated = task.copyWith(
      completed: !task.completed,
      completedAt: task.completed ? null : DateTime.now(),
      clearCompletedAt: task.completed,
    );
    final next = [...state.tasks];
    next[next.indexWhere((item) => item.taskId == task.taskId)] = updated;
    state = state.copyWith(tasks: next);
    await _persist(next);
    try {
      await api.mutation('tasks:setCompleted', {...identity.auth, 'taskId': task.taskId, 'completed': updated.completed});
    } catch (_) {
      await _enqueue('tasks:setCompleted', {'taskId': task.taskId, 'completed': updated.completed});
    }
  }

  Future<void> deleteTask(Task task) async {
    final identity = state.identity;
    if (identity == null) return;
    final next = state.tasks.where((item) => item.taskId != task.taskId).toList();
    state = state.copyWith(tasks: next);
    await _persist(next);
    try {
      await api.mutation('tasks:remove', {...identity.auth, 'taskId': task.taskId});
    } catch (_) {
      await _enqueue('tasks:remove', {'taskId': task.taskId});
    }
  }

  Future<void> saveEvent(CalendarEvent event) async {
    final identity = state.identity;
    if (identity == null) return;
    final next = [...state.events];
    final index = next.indexWhere((item) => item.eventId == event.eventId);
    if (index >= 0) {
      next[index] = event;
    } else {
      next.add(event);
    }
    next.sort((a, b) => a.startAt.compareTo(b.startAt));
    state = state.copyWith(events: next);
    await meta.put('events', next.map((e) => e.toMap()).toList());
    try {
      await api.mutation('events:upsert', {...identity.auth, 'event': event.serverPayload()});
    } catch (_) {
      await _enqueue('events:upsert', {'event': event.serverPayload()});
      state = state.copyWith(pendingOps: (meta.get('outbox') as List?)?.length ?? 0);
    }
  }

  Future<void> deleteEvent(CalendarEvent event) async {
    final identity = state.identity;
    if (identity == null) return;
    final next = state.events.where((item) => item.eventId != event.eventId).toList();
    state = state.copyWith(events: next);
    await meta.put('events', next.map((e) => e.toMap()).toList());
    try {
      await api.mutation('events:remove', {...identity.auth, 'eventId': event.eventId});
    } catch (_) {
      await _enqueue('events:remove', {'eventId': event.eventId});
      state = state.copyWith(pendingOps: (meta.get('outbox') as List?)?.length ?? 0);
    }
  }

  Future<void> updatePreferences(Map<String, dynamic> patch) async {
    final identity = state.identity;
    if (identity == null) return;
    final next = {...state.preferences, ...patch};
    state = state.copyWith(preferences: next);
    try {
      await api.mutation('preferences:update', {...identity.auth, ...patch});
    } catch (error) {
      state = state.copyWith(error: error.toString());
    }
  }

  Future<void> recordFocus({required int minutes, String? taskId, required bool completed}) async {
    final identity = state.identity;
    if (identity == null) return;
    final now = DateTime.now();
    try {
      await api.mutation('focus:record', {
        ...identity.auth,
        'sessionId': const Uuid().v4(),
        'taskId': taskId,
        'kind': 'focus',
        'startedAt': now.subtract(Duration(minutes: minutes)).millisecondsSinceEpoch,
        'endedAt': now.millisecondsSinceEpoch,
        'plannedMinutes': minutes,
        'completed': completed,
        'timezone': now.timeZoneName,
      });
    } catch (_) {}
  }

  Future<List<Map<String, dynamic>>> notifications() async {
    final identity = state.identity;
    if (identity == null) return [];
    try {
      final result = await api.query('notifications:list', {...identity.auth, 'limit': 100});
      return (result as List).map((item) => (item as Map).cast<String, dynamic>()).toList();
    } catch (_) {
      return [];
    }
  }

  Future<void> markNotificationsRead({String? id}) async {
    final identity = state.identity;
    if (identity == null) return;
    try {
      if (id == null) {
        await api.mutation('notifications:markAllRead', identity.auth);
      } else {
        await api.mutation('notifications:markRead', {...identity.auth, 'notificationId': id});
      }
    } catch (_) {}
  }

  Future<String?> sendTestNotification() async {
    final identity = state.identity;
    if (identity == null) return null;
    try {
      await api.action('push:sendTest', identity.auth);
      return null;
    } catch (error) {
      return error.toString();
    }
  }

  Future<void> registerFcm(String token) async {
    final identity = state.identity;
    if (identity == null) return;
    try {
      await api.mutation('fcm:registerToken', {
        ...identity.auth,
        'token': token,
        'platform': platformName,
      });
    } catch (_) {}
  }

  Future<void> signOut() async {
    _pollTimer?.cancel();
    await secure.deleteAll();
    await local.clear();
    meta.clear();
    state = AppState(ready: true);
  }
}

final apiProvider = Provider((ref) => ConvexApi());
final secureProvider = Provider((ref) => const FlutterSecureStorage());
final appControllerProvider = StateNotifierProvider<AppController, AppState>((ref) {
  throw UnimplementedError('initialized in main');
});
