import 'dart:convert';
import 'dart:io';
import 'dart:math';
import 'dart:typed_data';

import '../../app/app_config.dart';
import '../../constants/auth_constants.dart';
import 'api_error.dart';

class ApiClient {
  ApiClient({HttpClient? httpClient})
    : _httpClient = httpClient ?? HttpClient();

  final HttpClient _httpClient;

  Future<Map<String, dynamic>> post(
    String path,
    Map<String, dynamic> body, {
    String? token,
  }) async {
    return await _send(path, 'POST', body, token) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> get(String path, {String? token}) async {
    return await _send(path, 'GET', null, token) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>?> getNullable(
    String path, {
    String? token,
  }) async {
    return await _send(path, 'GET', null, token) as Map<String, dynamic>?;
  }

  Future<Map<String, dynamic>> put(
    String path,
    Map<String, dynamic>? body, {
    String? token,
  }) async {
    return await _send(path, 'PUT', body, token) as Map<String, dynamic>;
  }

  Future<List<dynamic>> getList(String path, {String? token}) async {
    return await _send(path, 'GET', null, token) as List<dynamic>;
  }

  Future<Map<String, dynamic>> patch(
    String path,
    Map<String, dynamic> body, {
    String? token,
  }) async {
    return await _send(path, 'PATCH', body, token) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> delete(String path, {String? token}) async =>
      await _send(path, 'DELETE', null, token) as Map<String, dynamic>;

  Future<Map<String, dynamic>> postMultipart(
    String path, {
    required Map<String, String> fields,
    required Uint8List bytes,
    required String fileName,
    required String mediaType,
    String? token,
  }) async {
    if (apiBaseUrl.isEmpty)
      throw ApiError(authClientErrorMessages['apiBaseRequired']!);
    final random = Random.secure();
    final boundary =
        'buytiva-${List<String>.generate(24, (_) => random.nextInt(16).toRadixString(16)).join()}';
    final uri = Uri.parse(
      '${apiBaseUrl.replaceFirst(RegExp(r'/+$'), '')}$apiVersionPrefix$path',
    );
    final request = await _httpClient.openUrl('POST', uri);
    request.headers.set(HttpHeaders.acceptHeader, 'application/json');
    request.headers.set(
      HttpHeaders.contentTypeHeader,
      'multipart/form-data; boundary=$boundary',
    );
    if (token != null)
      request.headers.set(HttpHeaders.authorizationHeader, 'Bearer $token');
    for (final entry in fields.entries) {
      request.write(
        '--$boundary\r\nContent-Disposition: form-data; name="${entry.key}"\r\n\r\n${entry.value}\r\n',
      );
    }
    final safeName = fileName.replaceAll(RegExp(r'[^A-Za-z0-9._-]'), '_');
    request.write(
      '--$boundary\r\nContent-Disposition: form-data; name="image"; filename="$safeName"\r\nContent-Type: $mediaType\r\n\r\n',
    );
    request.add(bytes);
    request.write('\r\n--$boundary--\r\n');
    final decoded = await _decodeJsonResponse(await request.close());
    return Map<String, dynamic>.from(decoded as Map);
  }

  Future<ApiBinaryResponse> getBytes(String path, {String? token}) async {
    if (apiBaseUrl.isEmpty)
      throw ApiError(authClientErrorMessages['apiBaseRequired']!);
    final uri = Uri.parse(
      '${apiBaseUrl.replaceFirst(RegExp(r'/+$'), '')}$apiVersionPrefix$path',
    );
    final request = await _httpClient.openUrl('GET', uri);
    request.headers.set(
      HttpHeaders.acceptHeader,
      'image/jpeg,image/png,image/webp',
    );
    if (token != null)
      request.headers.set(HttpHeaders.authorizationHeader, 'Bearer $token');
    final response = await request.close();
    if (response.statusCode < 200 || response.statusCode >= 300) {
      final decoded = jsonDecode(await response.transform(utf8.decoder).join());
      throw ApiError(
        apiErrorMessage(decoded) ?? authClientErrorMessages['requestFailed']!,
        statusCode: response.statusCode,
      );
    }
    return ApiBinaryResponse(
      await response
          .fold<BytesBuilder>(
            BytesBuilder(),
            (builder, chunk) => builder..add(chunk),
          )
          .then((builder) => builder.takeBytes()),
      response.headers.contentType?.mimeType ?? 'application/octet-stream',
    );
  }

  Future<dynamic> _send(
    String path,
    String method,
    Map<String, dynamic>? body,
    String? token,
  ) async {
    if (apiBaseUrl.isEmpty)
      throw ApiError(authClientErrorMessages['apiBaseRequired']!);
    final apiOrigin = apiBaseUrl.replaceFirst(RegExp(r'/+$'), '');
    final uri = Uri.parse('$apiOrigin$apiVersionPrefix$path');
    final request = await _httpClient.openUrl(method, uri);
    request.headers.set(HttpHeaders.acceptHeader, 'application/json');
    if (body != null) {
      request.headers.contentType = ContentType.json;
      request.write(jsonEncode(body));
    }
    if (token != null)
      request.headers.set(HttpHeaders.authorizationHeader, 'Bearer $token');
    final response = await request.close();
    return _decodeJsonResponse(response);
  }

  Future<dynamic> _decodeJsonResponse(HttpClientResponse response) async {
    final text = await response.transform(utf8.decoder).join();
    final dynamic decoded = text.isEmpty
        ? <String, dynamic>{}
        : jsonDecode(text);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      final message = apiErrorMessage(decoded);
      throw ApiError(
        message ?? authClientErrorMessages['requestFailed']!,
        statusCode: response.statusCode,
      );
    }
    return decoded;
  }
}

class ApiBinaryResponse {
  const ApiBinaryResponse(this.bytes, this.mediaType);
  final Uint8List bytes;
  final String mediaType;
}
