import 'package:flutter/material.dart';
import '../core/design_system/design_tokens.g.dart';

ThemeData buildBuytivaTheme() => _buildBuytivaTheme(Brightness.light);

ThemeData buildBuytivaDarkTheme() => _buildBuytivaTheme(Brightness.dark);

ThemeData _buildBuytivaTheme(Brightness brightness) {
  final isDark = brightness == Brightness.dark;
  final primary = isDark
      ? BuytivaDesignTokens.darkActionPrimary
      : BuytivaDesignTokens.lightActionPrimary;
  final onPrimary = isDark
      ? BuytivaDesignTokens.darkActionOnPrimary
      : BuytivaDesignTokens.lightActionOnPrimary;
  final surface = isDark
      ? BuytivaDesignTokens.darkBackgroundSurface
      : BuytivaDesignTokens.lightBackgroundSurface;
  final text = isDark
      ? BuytivaDesignTokens.darkTextPrimary
      : BuytivaDesignTokens.lightTextPrimary;
  final outline = isDark
      ? BuytivaDesignTokens.darkBorderDefault
      : BuytivaDesignTokens.lightBorderDefault;
  final scheme = ColorScheme.fromSeed(
    seedColor: primary,
    brightness: brightness,
    surface: surface,
  ).copyWith(
    primary: primary,
    onPrimary: onPrimary,
    secondary: isDark
        ? BuytivaDesignTokens.darkAccentOrange
        : BuytivaDesignTokens.lightAccentOrange,
    onSecondary: BuytivaDesignTokens.lightActionOnAccent,
    tertiary: primary,
    surface: surface,
    onSurface: text,
    error: isDark
        ? BuytivaDesignTokens.darkStatusErrorForeground
        : BuytivaDesignTokens.lightStatusErrorForeground,
    outline: outline,
  );
  return ThemeData(
    brightness: brightness,
    colorScheme: scheme,
    scaffoldBackgroundColor: isDark
        ? BuytivaDesignTokens.darkBackgroundCanvas
        : BuytivaDesignTokens.lightBackgroundCanvas,
    canvasColor: surface,
    dividerColor: outline,
    textTheme: (isDark ? ThemeData.dark() : ThemeData.light()).textTheme
        .apply(bodyColor: text, displayColor: text, fontFamily: 'Inter'),
    appBarTheme: AppBarTheme(
      backgroundColor: isDark
          ? BuytivaDesignTokens.darkBackgroundCanvas
          : BuytivaDesignTokens.lightBackgroundCanvas,
      foregroundColor: text,
      centerTitle: false,
      elevation: 0,
      scrolledUnderElevation: 0,
      surfaceTintColor: Colors.transparent,
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: surface,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(8),
        borderSide: BorderSide(color: outline),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(8),
        borderSide: BorderSide(color: outline),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(8),
        borderSide: BorderSide(color: primary, width: 2),
      ),
    ),
    useMaterial3: true,
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: const Size(44, 48),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
        backgroundColor: primary,
        foregroundColor: onPrimary,
      ),
    ),
    cardTheme: CardThemeData(
      color: surface,
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: BorderSide(color: outline),
      ),
    ),
  );
}
