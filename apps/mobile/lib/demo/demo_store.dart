import 'package:flutter/foundation.dart';

import 'demo_account_data.dart';

enum DemoRole { customer, procurer, admin, superadmin }

extension DemoRoleLabel on DemoRole {
  String get label => switch (this) {
    DemoRole.customer => 'Customer',
    DemoRole.procurer => 'Procurer',
    DemoRole.admin => 'Admin',
    DemoRole.superadmin => 'Super admin',
  };
}

class DemoShoppingList {
  DemoShoppingList(this.title, this.items);
  String title;
  final List<String> items;
}

class DemoOrder {
  DemoOrder(this.reference, this.title, this.status, this.description);
  final String reference;
  final String title;
  String status;
  final String description;
}

/// Ephemeral synthetic data. This store has no network or persistent storage.
class DemoStore extends ChangeNotifier {
  DemoStore() {
    resetDemoData();
  }

  static const password = 'BuytivaDemo2026!';
  DemoRole? role;
  late List<DemoShoppingList> shoppingLists;
  late List<DemoOrder> orders;
  late List<String> messages;
  late List<String> supportMessages;
  late String applicationStatus;
  late bool staffAccessEnabled;
  late Map<DemoRole, DemoProfile> profiles;
  late Map<DemoRole, List<DemoNotification>> notifications;
  late List<DemoServiceArea> serviceAreas;
  late bool procurerAvailable;

  bool signInDemoUser(String email, String enteredPassword) {
    if (enteredPassword != password) return false;
    for (final candidate in DemoRole.values) {
      if (email.trim().toLowerCase() == '${candidate.name}@demo.buytiva.test') {
        role = candidate;
        notifyListeners();
        return true;
      }
    }
    return false;
  }

  void signOutDemoUser() {
    role = null;
    notifyListeners();
  }

  void resetDemoData() {
    shoppingLists = [
      DemoShoppingList('Weekly groceries', ['Rice · 2 bags', 'Tomatoes · 6']),
      DemoShoppingList('Office supplies', ['Paper · 2 packs', 'Pens · 12']),
    ];
    orders = [
      DemoOrder(
        'BT-DEMO-104',
        'Weekly groceries',
        'Being prepared',
        'Requested by Ada Okafor · Lekki, Lagos',
      ),
      DemoOrder(
        'BT-DEMO-105',
        'Office supplies',
        'Awaiting review',
        'Requested by Tunde Bello · Ikeja, Lagos',
      ),
    ];
    messages = [
      'Ada: Please choose ripe tomatoes.',
      'Procurer: Noted, thank you.',
    ];
    supportMessages = ['Support: Welcome to the simulated help desk.'];
    applicationStatus = 'Awaiting review';
    staffAccessEnabled = true;
    profiles = createDemoProfiles();
    notifications = createDemoNotifications();
    serviceAreas = [
      DemoServiceArea('Ikeja, Lagos', active: true),
      DemoServiceArea('Yaba, Lagos', active: false),
    ];
    procurerAvailable = true;
    notifyListeners();
  }

  void updateDemoProfileName(DemoRole profileRole, String name) {
    profiles[profileRole]!.name = name.trim();
    notifyListeners();
  }

  void updateDemoProfilePhone(DemoRole profileRole, String phone) {
    profiles[profileRole]!.phone = phone.trim();
    notifyListeners();
  }

  void updateDemoCustomerAddress(String address) {
    profiles[DemoRole.customer]!.address = address.trim();
    notifyListeners();
  }

  void markDemoNotificationRead(DemoNotification notification) {
    notification.read = true;
    notifyListeners();
  }

  void setDemoProcurerAvailability(bool available) {
    procurerAvailable = available;
    notifyListeners();
  }

  void setDemoServiceAreaActive(DemoServiceArea area, bool active) {
    area.active = active;
    notifyListeners();
  }

  void addDemoServiceArea(String name) {
    serviceAreas.add(DemoServiceArea(name.trim(), active: true));
    notifyListeners();
  }

  void createShoppingList(String title) {
    shoppingLists.add(DemoShoppingList(title.trim(), []));
    notifyListeners();
  }

  void renameShoppingList(DemoShoppingList list, String title) {
    list.title = title.trim();
    notifyListeners();
  }

  void addShoppingListItem(DemoShoppingList list, String item) {
    list.items.add(item.trim());
    notifyListeners();
  }

  void removeShoppingListItem(DemoShoppingList list, int index) {
    list.items.removeAt(index);
    notifyListeners();
  }

  void setOrderStatus(DemoOrder order, String status) {
    order.status = status;
    notifyListeners();
  }

  void addDemoMessage(String message, {bool support = false}) {
    (support ? supportMessages : messages).add('You: ${message.trim()}');
    notifyListeners();
  }

  void setApplicationStatus(String status) {
    applicationStatus = status;
    notifyListeners();
  }

  void setStaffAccess(bool enabled) {
    staffAccessEnabled = enabled;
    notifyListeners();
  }
}
