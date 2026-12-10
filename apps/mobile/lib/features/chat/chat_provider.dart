import 'package:flutter/foundation.dart';

import '../../core/network/api_error.dart';
import 'chat_repository.dart';

class ChatProvider extends ChangeNotifier {
  ChatProvider({ChatRepository? repository})
    : _repository = repository ?? ChatRepository();

  final ChatRepository _repository;
  List<Map<String, dynamic>> conversations = [];
  List<Map<String, dynamic>> requests = [];
  bool isBusy = false;
  String? errorMessage;
  String? requestError;

  Future<void> load(String token, {required bool procurer}) async {
    isBusy = true;
    errorMessage = null;
    requestError = null;
    notifyListeners();
    try {
      conversations = await _repository.listConversations(token);
      try {
        requests = await _repository.listRequests(token, procurer: procurer);
      } on ApiError catch (error) {
        requestError = error.message;
      }
    } on ApiError catch (error) {
      errorMessage = error.message;
    } finally {
      isBusy = false;
      notifyListeners();
    }
  }

  Future<Map<String, dynamic>?> openConversation(
    String token,
    String requestId,
  ) async {
    errorMessage = null;
    try {
      final conversation = await _repository.createConversation(
        token,
        requestId,
      );
      conversations = [
        conversation,
        ...conversations.where((item) => item['id'] != conversation['id']),
      ];
      notifyListeners();
      return conversation;
    } on ApiError catch (error) {
      errorMessage = error.message;
      notifyListeners();
      return null;
    }
  }
}
