import 'package:flutter/widgets.dart';

// phosphor_flutter 2.1.0 provides these fonts, but its IconData subclass is
// incompatible with Flutter 3.44+. Keep these code points in sync with it.
@staticIconProvider
abstract final class PhosphorIconsRegular {
  static const arrowsClockwise = IconData(0xe094, fontFamily: 'PhosphorRegular', fontPackage: 'phosphor_flutter', matchTextDirection: true);
  static const bell = IconData(0xe0ce, fontFamily: 'PhosphorRegular', fontPackage: 'phosphor_flutter', matchTextDirection: true);
  static const caretRight = IconData(0xe13a, fontFamily: 'PhosphorRegular', fontPackage: 'phosphor_flutter', matchTextDirection: true);
  static const chatCircle = IconData(0xe168, fontFamily: 'PhosphorRegular', fontPackage: 'phosphor_flutter', matchTextDirection: true);
  static const chatCircleDots = IconData(0xe16c, fontFamily: 'PhosphorRegular', fontPackage: 'phosphor_flutter', matchTextDirection: true);
  static const checkCircle = IconData(0xe184, fontFamily: 'PhosphorRegular', fontPackage: 'phosphor_flutter', matchTextDirection: true);
  static const clipboardText = IconData(0xe198, fontFamily: 'PhosphorRegular', fontPackage: 'phosphor_flutter', matchTextDirection: true);
  static const headset = IconData(0xe584, fontFamily: 'PhosphorRegular', fontPackage: 'phosphor_flutter', matchTextDirection: true);
  static const image = IconData(0xe2ca, fontFamily: 'PhosphorRegular', fontPackage: 'phosphor_flutter', matchTextDirection: true);
  static const lock = IconData(0xe2fa, fontFamily: 'PhosphorRegular', fontPackage: 'phosphor_flutter', matchTextDirection: true);
  static const magnifyingGlass = IconData(0xe30c, fontFamily: 'PhosphorRegular', fontPackage: 'phosphor_flutter', matchTextDirection: true);
  static const mapTrifold = IconData(0xe31a, fontFamily: 'PhosphorRegular', fontPackage: 'phosphor_flutter', matchTextDirection: true);
  static const package = IconData(0xe390, fontFamily: 'PhosphorRegular', fontPackage: 'phosphor_flutter', matchTextDirection: true);
  static const paperPlaneRight = IconData(0xe396, fontFamily: 'PhosphorRegular', fontPackage: 'phosphor_flutter', matchTextDirection: true);
  static const plus = IconData(0xe3d4, fontFamily: 'PhosphorRegular', fontPackage: 'phosphor_flutter', matchTextDirection: true);
  static const shieldCheck = IconData(0xe40c, fontFamily: 'PhosphorRegular', fontPackage: 'phosphor_flutter', matchTextDirection: true);
  static const shoppingCart = IconData(0xe41e, fontFamily: 'PhosphorRegular', fontPackage: 'phosphor_flutter', matchTextDirection: true);
  static const signOut = IconData(0xe42a, fontFamily: 'PhosphorRegular', fontPackage: 'phosphor_flutter', matchTextDirection: true);
  static const sun = IconData(0xe472, fontFamily: 'PhosphorRegular', fontPackage: 'phosphor_flutter', matchTextDirection: true);
  static const trash = IconData(0xe4a6, fontFamily: 'PhosphorRegular', fontPackage: 'phosphor_flutter', matchTextDirection: true);
  static const userCircle = IconData(0xe4c4, fontFamily: 'PhosphorRegular', fontPackage: 'phosphor_flutter', matchTextDirection: true);
  static const x = IconData(0xe4f6, fontFamily: 'PhosphorRegular', fontPackage: 'phosphor_flutter', matchTextDirection: true);
}

@staticIconProvider
abstract final class PhosphorIconsFill {
  static const checkCircle = IconData(0xe184, fontFamily: 'PhosphorFill', fontPackage: 'phosphor_flutter', matchTextDirection: true);
  static const moon = IconData(0xe330, fontFamily: 'PhosphorFill', fontPackage: 'phosphor_flutter', matchTextDirection: true);
  static const sun = IconData(0xe472, fontFamily: 'PhosphorFill', fontPackage: 'phosphor_flutter', matchTextDirection: true);
}
