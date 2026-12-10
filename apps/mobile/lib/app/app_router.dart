import 'package:flutter/widgets.dart';

import '../features/auth/login_screen.dart';
import '../features/auth/register_screen.dart';
import '../features/auth/procurer_application_screen.dart';
import '../features/auth/invitation_screen.dart';
import '../features/auth/password_recovery_screen.dart';
import '../features/auth/change_password_screen.dart';
import '../features/home/home_screen.dart';
import '../features/addresses/addresses_screen.dart';
import '../features/auth/auth_landing_screen.dart';
import '../features/auth/security_settings_screen.dart';
import '../features/admin/admin_administrators_screen.dart';
import '../features/chat/conversations_screen.dart';
import '../features/admin/procurer_applications_screen.dart';
import '../features/shopping_lists/create_shopping_list_screen.dart';
import '../features/shopping_lists/shopping_list_details_screen.dart';
import '../features/shopping_lists/shopping_lists_screen.dart';

class BuytivaAppRouter {
  static const String homeRoute = '/';

  static final Map<String, WidgetBuilder> routes = {
    homeRoute: (_) => const AuthLandingScreen(),
    '/login': (_) => const LoginScreen(),
    '/addresses': (_) => const AddressesScreen(),
    '/messages': (_) => const ConversationsScreen(),
    '/home': (_) => const HomeScreen(),
    '/register': (_) => const RegisterScreen(),
    '/procurer-application': (_) => const ProcurerApplicationScreen(),
    '/invitation': (_) => const InvitationScreen(),
    '/password-recovery': (_) => const PasswordRecoveryScreen(),
    '/change-password': (_) => const ChangePasswordScreen(),
    '/admin/staff': (_) => const AdminAdministratorsScreen(),
    '/admin/procurer-applications': (_) => const ProcurerApplicationsScreen(),
    '/security': (_) => const SecuritySettingsScreen(),
    '/shopping-lists': (_) => const ShoppingListsScreen(),
    '/shopping-lists/create': (_) => const CreateShoppingListScreen(),
    '/shopping-lists/details': (context) => ShoppingListDetailsScreen(
      listId: ModalRoute.of(context)!.settings.arguments! as String,
    ),
  };
}
