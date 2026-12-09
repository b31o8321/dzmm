// v1.12.0 UX 审计 golden 渲染取证（评审工件，不属于产品代码）。
// 用真实页面组件在手机视口（392x844@3x）渲染关键状态，
// 输出 PNG 到 test/goldens/ux-audit/，并收集 RenderFlex 溢出异常。
// 运行：flutter test --update-goldens test/ux_audit_golden_test.dart
import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:dzmm_mobile/local_host_port.dart';
import 'package:dzmm_mobile/main.dart';
import 'package:dzmm_mobile/session_store.dart';

class _MemoryStore implements SessionStore {
  LocalSession session = const LocalSession();
  String theme = 'candle';

  @override
  Future<LocalSession> read() async => session;

  @override
  Future<void> save(LocalSession value) async => session = value;

  @override
  Future<String?> readTheme() async => theme;

  @override
  Future<void> saveTheme(String value) async => theme = value;
}

class _AuditPort implements LocalHostPort {
  final List<WorldSummary> worlds;
  final RunSnapshot? run;

  _AuditPort({this.worlds = const [], this.run});

  @override
  Future<Map<String, dynamic>> runtimeHealth() async => {'runtime': 'fake', 'storage': 'memory'};

  @override
  Future<List<WorldSummary>> listWorlds() async => worlds;

  @override
  Future<WorldDetail> getWorld(String worldId) async => const WorldDetail(
        id: 'world-1',
        name: '雾港',
        status: 'active',
        worldVersionId: 'version-1',
        runs: [RunSummary(id: 'run-1', heroName: '米拉', revision: 3)],
      );

  @override
  Future<void> archiveWorld(String worldId) async {}

  @override
  Future<void> restoreWorld(String worldId) async {}

  @override
  Future<void> deleteWorld(String worldId) async {}

  @override
  Future<ComposeResult> createRun(String worldId, Map<String, dynamic> payload) => throw UnimplementedError();

  @override
  Future<Map<String, dynamic>> exportWorld(String worldId) => throw UnimplementedError();

  @override
  Future<ComposeResult> importWorld(Map<String, dynamic> payload) => throw UnimplementedError();

  @override
  Future<Map<String, dynamic>> exportRun(String runId) => throw UnimplementedError();

  @override
  Future<ComposeResult> cloneRun(Map<String, dynamic> payload) => throw UnimplementedError();

  @override
  Future<Map<String, dynamic>> worldTemplate({String name = 'fog-harbor'}) async => {};

  @override
  Future<List<ModelProfile>> listModelProfiles() async => const [
        ModelProfile(
          id: 'm1',
          name: '本机 Ollama · qwen3.5-abliterated-9b 稳定档',
          providerType: 'ollama',
          baseUrl: 'http://127.0.0.1:11434',
          modelName: 'huihui_ai/qwen3.5-abliterated:9b',
          isDefault: true,
        ),
        ModelProfile(
          id: 'm2',
          name: '🎉 云端 OpenAI 兼容中转（gpt-5.5-luna 备用线）',
          providerType: 'openai',
          baseUrl: 'https://cpr.flatkey.example/v1',
          modelName: 'gpt-5.5-luna',
          isDefault: false,
        ),
      ];

  @override
  Future<ModelProfile> createModelProfile(Map<String, dynamic> profile) => throw UnimplementedError();

  @override
  Future<ModelProfile> updateModelProfile(String profileId, Map<String, dynamic> profile) => throw UnimplementedError();

  @override
  Future<ModelProfile> setDefaultModelProfile(String profileId) => throw UnimplementedError();

  @override
  Future<void> deleteModelProfile(String profileId) async {}

  @override
  Future<ModelProbeResult> probeModelProfile(String profileId) => throw UnimplementedError();

  @override
  Future<List<DiscoveredModelServer>> scanLanModelServers() async => const [];

  @override
  Future<List<String>> listRemoteModels(String providerType, String baseUrl, {String? apiKey}) async => const [];

  @override
  Future<AIWorldDraft> generateDraft(Map<String, dynamic> brief) => throw UnimplementedError();

  @override
  Future<AIWorldDraft> validateDraft(Map<String, dynamic> draft) => throw UnimplementedError();

  @override
  Future<ComposeResult> composeWorld(Map<String, dynamic> payload) => throw UnimplementedError();

  @override
  Future<RunSnapshot> getRun(String runId) async => run!;

  @override
  Future<RunSnapshot> choose(String runId, Map<String, dynamic> payload) => throw UnimplementedError();

  @override
  Future<RunSnapshot> playTurn(String runId, Map<String, dynamic> payload) => throw UnimplementedError();

  @override
  Future<bool> cancelOperation(String requestId) async => false;

  @override
  Future<RunSnapshot> rollback(String runId, Map<String, dynamic> payload) => throw UnimplementedError();
}

const _longNarrative =
    '潮雾在栈桥下翻涌，灯笼的光晕被水汽揉成一片片模糊的暖斑。米拉把外套的领子竖起来，'
    '听见码头尽头传来缆绳绷紧的吱呀声——「雾灯一盏一盏灭掉了，」岚压低声音，'
    '「有人不想让我们看清今晚靠岸的是什么。」她递来一枚铜制的港印，掌心还带着体温。'
    '远处钟楼敲了九下，声音在水汽里发闷，像隔着一层湿布。🦑 tide-stalker 的低鸣从船底传来，'
    '啊啊啊啊啊啊啊啊啊啊啊啊啊啊啊啊啊啊啊啊啊这是超长连续片段压测，'
    'supercalifragilisticexpialidocious_dont_break_me_please_1234567890 是超长英文串压测。'
    '「记住，」岚说，「在雾港，名字比命值钱。」';

RunSnapshot _openingRun() => RunSnapshot({
      'run_id': 'run-1',
      'state': {'revision': 3, 'ending': null},
      'story_beats': [
        {
          'kind': 'opening',
          'title': '潮雾抵港',
          'location': '雾港码头',
          'narrative': _longNarrative,
          'dialogue': {'speaker': '岚', 'text': '别让这里替你作出第一个决定。'},
          'objective': '确认眼前的局势。',
          'guidance': '你可以选择救岚，或先去灯塔。',
        },
      ],
      'available_choices': [
        {'id': 'c1', 'label': '救岚'},
        {
          'id': 'c2',
          'label': '先去灯塔点亮雾灯，弄清今晚靠岸的船到底运的是什么货（这是一个用来压测换行的超长选项标签文案）',
        },
        {'id': 'c3', 'label': '🦑 跟着夜潮鬼影走'},
      ],
      'turns': <Map<String, dynamic>>[],
    });

RunSnapshot _midgameRun() => RunSnapshot({
      'run_id': 'run-1',
      'state': {
        'revision': 9,
        'ending': null,
        'location_id': 'tidewharf',
        'clock': {'day': 2, 'now_minutes': 1150, 'unit': '潮汐', 'countdown': {'warn_at': 1200}},
        'ruleset': {
          'enabled_capabilities': ['trpg', 'resources', 'combat', 'chapters', 'choices', 'endings'],
        },
        'hero': {'name': '米拉', 'skills': ['insight', 'survival']},
        'npc_state': {
          'tide-wraith': {'id': 'tide-wraith', 'name': '夜潮鬼影', 'met': true, 'location_id': 'tidewharf'},
          'old-diver-who-never-takes-off-his-brass-helmet': {
            'id': 'old-diver-who-never-takes-off-his-brass-helmet',
            'name': '从不摘下黄铜头盔的老潜水员（超长 NPC 名压测样例）',
            'met': true,
            'location_id': 'tidewharf',
          },
        },
        'combat': {
          'participants': {
            'tide-wraith': {'role': 'npc', 'max_hp': 8, 'hp': 5, 'defeated': false},
          },
        },
        'inventory': [
          {'id': 'healing-herb', 'quantity': 2},
          {'id': 'harbor-seal-of-unusual-length-name', 'quantity': 1},
        ],
        'quests': {
          'find-relic': {'status': 'active', 'completed_turn': 0, 'activated_turn': 0},
          'light-the-fog-lanterns-before-the-tide-comes-and-the-names-are-lost': {
            'status': 'completed',
            'completed_turn': 6,
            'activated_turn': 1,
          },
        },
        'chapter': {'id': 'ch2'},
        'relationships': {
          'lan': {'dimensions': {'affection': 3, 'trust': 2}},
        },
      },
      'presentation': {
        'world_name': '雾港',
        'locations': {'tidewharf': '潮声栈桥'},
        'resources': {
          'healing-herb': '治疗草药',
          'harbor-seal-of-unusual-length-name': '港印（刻着一整段看不清的旧契约全文压测样例）',
        },
        'resource_effects': {'healing-herb': {'heal': 5}},
        'skills': {'base': ['insight', 'survival', 'stealth', 'persuasion'], 'world': []},
        'quests': {
          'find-relic': '寻找遗物',
          'light-the-fog-lanterns-before-the-tide-comes-and-the-names-are-lost': '点亮雾灯（潮水淹没栈桥前保住全港的名字）',
        },
        'chapters': {'ch2': '第二章 · 无名的潮水'},
        'relationships': {'lan': '岚'},
      },
      'story_beats': [
        {
          'kind': 'opening',
          'title': '潮雾抵港',
          'location': '雾港码头',
          'narrative': _longNarrative,
          'objective': '确认眼前的局势。',
          'guidance': '你可以选择救岚。',
        },
        {
          'kind': 'turn',
          'title': '港印入手',
          'location': '潮声栈桥',
          'narrative': _longNarrative,
          'dialogues': [
            {'speaker': '从不摘下黄铜头盔的老潜水员（超长 NPC 名压测样例）', 'text': '年轻人，别盯着印文看太久，它也在看你。'},
            {'speaker': '岚', 'text': '钟声停了……这不对，潮汐钟不该停。⏳'},
          ],
          'objective': '查清是谁灭了雾灯。',
          'guidance': '夜潮鬼影仍在栈桥附近徘徊。',
          'state_feedback': ['获得 港印（刻着一整段看不清的旧契约全文压测样例） ×1', '岚 好感 +1', '任务「点亮雾灯」已完成'],
        },
      ],
      'available_choices': [
        {'id': 'c1', 'label': '救岚'},
        {'id': 'c2', 'label': '先去灯塔点亮雾灯，弄清今晚靠岸的船到底运的是什么货（超长选项标签压测样例）'},
      ],
      'turns': [
        {'id': 't1', 'kind': 'turn', 'sequence': 1, 'player_input': '我接过港印，决定先救岚再说。', 'narrative': '……'},
        {'id': 't2', 'kind': 'turn', 'sequence': 2, 'player_input': '我沿着栈桥走向灯塔，一路留意缆绳与船身的异响。', 'narrative': '……'},
      ],
    });

Future<void> _shoot(WidgetTester tester, String name) async {
  await expectLater(
    find.byType(DzmmMobileApp),
    matchesGoldenFile('goldens/ux-audit/$name.png'),
  );
}

void main() {
  final overflows = <Map<String, dynamic>>[];
  final originalOnError = FlutterError.onError;
  FlutterError.onError = (details) {
    final text = details.toString();
    if (text.contains('overflowed') || text.contains('RenderFlex')) {
      overflows.add({
        'context': details.context?.toString().split('\n').first,
        'summary': details.summary?.toString(),
        'snippet': text.split('\n').take(6).join(' | '),
      });
    }
    originalOnError?.call(details);
  };

  testWidgets('渲染手机视口全页面 golden', (tester) async {
    tester.view.physicalSize = const Size(392 * 3, 844 * 3);
    tester.view.devicePixelRatio = 3.0;
    addTearDown(tester.view.reset);

    // 1. 世界页 · 空态
    await tester.pumpWidget(DzmmMobileApp(port: _AuditPort(), sessionStore: _MemoryStore()));
    await tester.pumpAndSettle();
    await _shoot(tester, '01-worlds-empty');

    // 2. 世界页 · 列表（含超长/emoji 世界名压测）
    final listPort = _AuditPort(worlds: const [
      WorldSummary(id: 'w1', name: '雾港', status: 'active', runCount: 3, latestRunId: 'run-1'),
      WorldSummary(
        id: 'w2',
        name: '夜市妖怪侦探社：万味长街的灯笼鬼开始吞噬食客的名字（超长世界名压测样例）🎉🏮',
        status: 'active',
        runCount: 1,
        latestRunId: null,
      ),
      WorldSummary(id: 'w3', name: '钟楼疑案', status: 'archived', runCount: 0, latestRunId: null),
    ]);
    await tester.pumpWidget(DzmmMobileApp(port: listPort, sessionStore: _MemoryStore()));
    await tester.pumpAndSettle();
    await _shoot(tester, '02-worlds-list');

    // 3. 游玩页 · 开局（超长叙事 + 选项压测）
    final openingPort = _AuditPort(worlds: const [
      WorldSummary(id: 'w1', name: '雾港', status: 'active', runCount: 3, latestRunId: 'run-1'),
    ], run: _openingRun());
    final store = _MemoryStore()..session = const LocalSession(runId: 'run-1');
    await tester.pumpWidget(DzmmMobileApp(port: openingPort, sessionStore: store));
    await tester.pumpAndSettle();
    await _shoot(tester, '03-play-opening');

    // 4. 游玩页 · 中盘（战斗/任务/时钟/关系/双回合历史压测）
    final midPort = _AuditPort(run: _midgameRun());
    await tester.pumpWidget(DzmmMobileApp(port: midPort, sessionStore: store));
    await tester.pumpAndSettle();
    await _shoot(tester, '04-play-midgame');

    // 5. 游玩页 · 检定与物品面板（底部 sheet）
    final skillBtn = find.textContaining('检定与物品');
    if (await skillBtn.evaluate().isNotEmpty) {
      await tester.tap(skillBtn.first);
      await tester.pumpAndSettle();
      await _shoot(tester, '05-play-skills-sheet');
      final close = find.text('关闭');
      if (await close.evaluate().isNotEmpty) {
        await tester.tap(close.first);
        await tester.pumpAndSettle();
      }
    }

    // 6. 世界页入口 → 创建页
    await tester.pumpWidget(DzmmMobileApp(port: listPort, sessionStore: _MemoryStore()));
    await tester.pumpAndSettle();
    final fab = find.text('创建本机世界');
    if (await fab.evaluate().isNotEmpty) {
      await tester.tap(fab.first);
      await tester.pumpAndSettle();
      await _shoot(tester, '06-create-page');
    }

    // 7. 模型页 · 列表
    await tester.pumpWidget(DzmmMobileApp(port: _AuditPort(worlds: const []), sessionStore: _MemoryStore()));
    await tester.pumpAndSettle();
    await tester.tap(find.text('模型'));
    await tester.pumpAndSettle();
    await _shoot(tester, '07-models-list');

    // 8. 模型页 · 新建表单
    final newBtn = find.text('新建');
    if (await newBtn.evaluate().isNotEmpty) {
      await tester.tap(newBtn.first);
      await tester.pumpAndSettle();
      await _shoot(tester, '08-model-edit');
    }

    // 9. 设置页
    await tester.tap(find.text('设置'));
    await tester.pumpAndSettle();
    await _shoot(tester, '09-settings');
  });

  tearDownAll(() {
    FlutterError.onError = originalOnError;
    File('/tmp/ux-audit-mobile-overflows.json').writeAsStringSync(
      JsonEncoder.withIndent('  ').convert(overflows),
    );
    // ignore: avoid_print
    print('UX_AUDIT_OVERFLOWS=${overflows.length}');
  });
}
