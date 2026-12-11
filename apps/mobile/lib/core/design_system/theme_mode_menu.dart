import 'package:flutter/material.dart';
import 'package:buytiva_mobile/core/design_system/phosphor_icons.dart';

import 'theme_mode_controller.dart';

class BuytivaThemeModeMenu extends StatelessWidget {
  const BuytivaThemeModeMenu({super.key});

  @override
  Widget build(BuildContext context) {
    final mode = BuytivaThemeModeController.mode.value;
    final icon = switch (mode) {
      ThemeMode.dark => PhosphorIconsFill.moon,
      ThemeMode.system => PhosphorIconsRegular.sun,
      ThemeMode.light => PhosphorIconsFill.sun,
    };

    return PopupMenuButton<ThemeMode>(
      tooltip: 'Choose appearance',
      initialValue: mode,
      onSelected: (value) async {
        await BuytivaThemeModeController.set(value);
      },
      icon: Icon(icon, semanticLabel: 'Appearance'),
      itemBuilder: (context) => const [
        PopupMenuItem(
          value: ThemeMode.light,
          child: Text('Light'),
        ),
        PopupMenuItem(
          value: ThemeMode.dark,
          child: Text('Dark'),
        ),
        PopupMenuItem(
          value: ThemeMode.system,
          child: Text('System'),
        ),
      ],
    );
  }
}
