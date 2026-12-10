import 'package:flutter/material.dart';

import 'app/app.dart';
import 'core/design_system/error_catalog.dart';
import 'core/design_system/theme_mode_controller.dart';
import 'demo/demo_app.dart';

const bool demoModeEnabled = bool.fromEnvironment('DEMO_MODE', defaultValue: false);

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await BuytivaThemeModeController.load();
  if (demoModeEnabled) {
    runApp(const DemoApp());
    return;
  }
  await BuytivaErrorCatalog.load();
  runApp(const BuytivaApp());
}
