import 'package:flutter/material.dart';
import 'package:buytiva_mobile/core/design_system/phosphor_icons.dart';

import '../../core/auth/secure_session_store.dart';
import '../../core/network/api_error.dart';
import '../../constants/auth_constants.dart';
import 'admin_staff_member_card.dart';
import '../auth/auth_repository.dart';
import 'staff_invitation_form.dart';
import 'staff_permissions_editor_dialog.dart';

class AdminAdministratorsScreen extends StatefulWidget {
  const AdminAdministratorsScreen({
    super.key,
    this.repository,
    this.sessionLoader,
  });

  final AuthRepository? repository;
  final Future<Map<String, dynamic>?> Function()? sessionLoader;

  @override
  State<AdminAdministratorsScreen> createState() =>
      _AdminAdministratorsScreenState();
}

class _AdminAdministratorsScreenState extends State<AdminAdministratorsScreen> {
  late final AuthRepository _repository;
  final _store = const SecureSessionStore();
  final _email = TextEditingController();
  final _name = TextEditingController();
  final _reason = TextEditingController();
  List<Map<String, dynamic>> _staff = [];
  Map<String, dynamic> _profiles = {};
  List<String> _permissionCodes = [];
  String _role = 'ADMIN';
  String? _profile;
  String? _error;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _repository = widget.repository ?? AuthRepository();
    _load();
  }

  @override
  void dispose() {
    _email.dispose();
    _name.dispose();
    _reason.dispose();
    super.dispose();
  }

  Future<String?> _accessToken() async {
    final session = widget.sessionLoader != null
        ? await widget.sessionLoader!()
        : await _store.read();
    return session?['accessToken'] as String?;
  }

  Future<void> _load() async {
    if (!mounted) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final token = await _accessToken();
      if (token == null || token.isEmpty) {
        throw const ApiError('Sign in again to continue.');
      }
      final values = await Future.wait([
        _repository.listStaff(token),
        _repository.getStaffPermissions(token),
      ]);
      _staff = (values[0] as List<dynamic>)
          .map((value) => value as Map<String, dynamic>)
          .toList();
      final permissions = values[1] as Map<String, dynamic>;
      _permissionCodes = (permissions['codes'] as List<dynamic>).cast<String>();
      _profiles = permissions['profiles'] as Map<String, dynamic>;
      _profile ??= _profiles.isEmpty ? null : _profiles.keys.first;
    } on ApiError catch (error) {
      _error = error.message;
    } catch (_) {
      _error = authClientErrorMessages['staffLoadFailed'];
    }
    if (mounted) setState(() => _busy = false);
  }

  Future<void> _invite() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final token = await _accessToken();
      if (token == null || token.isEmpty) {
        throw const ApiError('Sign in again to continue.');
      }
      await _repository.inviteStaff(
        token,
        email: _email.text.trim(),
        displayName: _name.text.trim(),
        reason: _reason.text.trim(),
        role: _role,
        permissionProfile: _profile,
      );
      _email.clear();
      _name.clear();
      _reason.clear();
      await _load();
    } on ApiError catch (error) {
      if (mounted) setState(() => _error = error.message);
    } catch (_) {
      if (mounted) {
        setState(() => _error = authClientErrorMessages['staffInviteFailed']);
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _updateStaff(String userId, String action) async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final token = await _accessToken();
      if (token == null || token.isEmpty) {
        throw const ApiError('Sign in again to continue.');
      }
      await _repository.updateStaffState(
        token,
        userId,
        _reason.text.trim(),
        action,
      );
      _reason.clear();
      await _load();
    } on ApiError catch (error) {
      if (mounted) setState(() => _error = error.message);
    } catch (_) {
      if (mounted) {
        setState(() => _error = authClientErrorMessages['staffActionFailed']);
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _editStaffPermissions(Map<String, dynamic> member) async {
    final current = (member['permissions'] as List<dynamic>? ?? [])
        .cast<String>()
        .where(_permissionCodes.contains)
        .toList();
    final selection = await showStaffPermissionsEditorDialog(
      context: context,
      displayName:
          member['displayName'] as String? ?? member['email'] as String,
      permissionCodes: _permissionCodes,
      selectedCodes: current,
    );
    if (selection == null || !mounted) return;

    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final token = await _accessToken();
      if (token == null || token.isEmpty) {
        throw const ApiError('Sign in again to continue.');
      }
      await _repository.updateStaffPermissions(
        token,
        member['id'] as String,
        permissionCodes: selection.permissionCodes,
        reason: selection.reason,
      );
      await _load();
    } on ApiError catch (error) {
      if (mounted) setState(() => _error = error.message);
    } catch (_) {
      if (mounted) {
        setState(
          () => _error = authClientErrorMessages['staffPermissionUpdateFailed'],
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('Staff management'),
      actions: [
        IconButton(
          onPressed: _busy ? null : _load,
          tooltip: 'Refresh staff',
          icon: const Icon(PhosphorIconsRegular.arrowsClockwise),
        ),
      ],
    ),
    body: ListView(
      padding: const EdgeInsets.all(20),
      children: [
        if (_busy) const LinearProgressIndicator(),
        if (_error != null)
          Semantics(
            liveRegion: true,
            child: Text(
              _error!,
              style: TextStyle(color: Theme.of(context).colorScheme.error),
            ),
          ),
        StaffInvitationForm(
          emailController: _email,
          nameController: _name,
          reasonController: _reason,
          role: _role,
          profile: _profile,
          profiles: _profiles,
          enabled: !_busy,
          onRoleChanged: (value) => setState(() => _role = value),
          onProfileChanged: (value) => setState(() => _profile = value),
          onInvite: _invite,
        ),
        const Divider(),
        for (final member in _staff)
          AdminStaffMemberCard(
            member: member,
            enabled: !_busy,
            onEditPermissions: () => _editStaffPermissions(member),
            onAction: (action) => _updateStaff(member['id'] as String, action),
          ),
      ],
    ),
  );
}
