import 'demo_store.dart';

class DemoProfile {
  DemoProfile(this.name, this.phone, this.address);
  String name;
  String phone;
  String address;
}

class DemoServiceArea {
  DemoServiceArea(this.name, {required this.active});
  final String name;
  bool active;
}

class DemoNotification {
  DemoNotification(this.message, {this.read = false});
  final String message;
  bool read;
}

Map<DemoRole, DemoProfile> createDemoProfiles() => {
  DemoRole.customer: DemoProfile(
    'Ada Okafor',
    '0800 000 0101',
    '12 Demo Crescent, Ikeja, Lagos',
  ),
  DemoRole.procurer: DemoProfile('Tomi Bello', '0800 000 0102', ''),
  DemoRole.admin: DemoProfile('Zara Musa', '0800 000 0103', ''),
  DemoRole.superadmin: DemoProfile('Sam Adeyemi', '0800 000 0104', ''),
};

Map<DemoRole, List<DemoNotification>> createDemoNotifications() => {
  DemoRole.customer: [
    DemoNotification('Your sample grocery order is being prepared.'),
    DemoNotification('Your sample office list is ready to review.'),
  ],
  DemoRole.procurer: [
    DemoNotification('A sample shopping request is awaiting review.'),
    DemoNotification('Your sample service areas are ready to review.'),
  ],
  DemoRole.admin: [
    DemoNotification('A sample procurer application is awaiting review.'),
    DemoNotification('A sample support conversation is available.'),
  ],
  DemoRole.superadmin: [],
};
