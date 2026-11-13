<?php
/**
 * ============================================================================
 * SERVIDOR WEBSOCKET NATIVO EN PHP 8.x CLI (PROTOCOLO RFC 6455)
 * PROYECTO: Tablero Colaborativo de Estudio en Tiempo Real (CSCL)
 * EJECUCIÓN: php backend/websocket/server.php
 * ============================================================================
 */

declare(strict_types=1);

if (php_sapi_name() !== 'cli') {
    http_response_code(403);
    exit("Este servidor WebSocket debe ejecutarse desde la linea de comandos (CLI).\n");
}

require_once __DIR__ . '/../helpers/jwt_helper.php';

$host = '0.0.0.0';
$port = 8080;

$serverSocket = @stream_socket_server("tcp://{$host}:{$port}", $errno, $errstr);
if (!$serverSocket) {
    fwrite(STDERR, "[ERROR] No se pudo iniciar el servidor WebSocket en {$host}:{$port} -> {$errstr} ({$errno})\n");
    exit(1);
}

stream_set_blocking($serverSocket, false);

echo "====================================================================\n";
echo " [EduBoard WS] Servidor WebSocket nativo activo en ws://localhost:{$port}\n";
echo " Presiona Ctrl + C para detener el servicio.\n";
echo "====================================================================\n";

/**
 * Estructura de clientes conectados:
 * $clients[$clientId] = [
 *   'socket'    => resource,
 *   'handshake' => bool,
 *   'buffer'    => string,
 *   'user_id'   => ?string,
 *   'user_name' => string,
 *   'user_role' => string,
 *   'board_id'  => ?string
 * ]
 */
$clients = [];

// ----------------------------------------------------------------------------
// FUNCIONES AUXILIARES RFC 6455 (HANDSHAKE & DATA FRAMES)
// ----------------------------------------------------------------------------

function performHandshake($socket, string $headers): bool {
    if (!preg_match("/Sec-WebSocket-Key:\s*(.+)\r\n/i", $headers, $matches)) {
        return false;
    }

    $key = trim($matches[1]);
    $acceptKey = base64_encode(sha1($key . '258EAFA5-E914-47DA-95CA-C5AB0DC85B11', true));

    $response = "HTTP/1.1 101 Switching Protocols\r\n" .
                "Upgrade: websocket\r\n" .
                "Connection: Upgrade\r\n" .
                "Sec-WebSocket-Accept: {$acceptKey}\r\n\r\n";

    @fwrite($socket, $response);
    return true;
}

function encodeWebSocketFrame(string $payload, int $opcode = 0x1): string {
    $firstByte = 0x80 | ($opcode & 0x0F); // FIN = 1
    $length = strlen($payload);

    if ($length <= 125) {
        return pack('CC', $firstByte, $length) . $payload;
    }
    if ($length <= 65535) {
        return pack('CCn', $firstByte, 126, $length) . $payload;
    }
    return pack('CCJ', $firstByte, 127, $length) . $payload;
}

/**
 * Decodifica una o más tramas WebSocket acumuladas en el buffer TCP del cliente.
 * Retorna lista de ['opcode' => int, 'payload' => string]
 */
function decodeWebSocketFrames(string &$buffer): array {
    $frames = [];

    while (strlen($buffer) >= 2) {
        $firstByte  = ord($buffer[0]);
        $secondByte = ord($buffer[1]);

        $opcode     = $firstByte & 0x0F;
        $isMasked   = ($secondByte & 0x80) !== 0;
        $payloadLen = $secondByte & 0x7F;
        $offset     = 2;

        if ($payloadLen === 126) {
            if (strlen($buffer) < 4) break;
            $payloadLen = unpack('n', substr($buffer, 2, 2))[1];
            $offset = 4;
        } elseif ($payloadLen === 127) {
            if (strlen($buffer) < 10) break;
            $payloadLen = unpack('J', substr($buffer, 2, 8))[1];
            $offset = 10;
        }

        $maskKey = '';
        if ($isMasked) {
            if (strlen($buffer) < $offset + 4) break;
            $maskKey = substr($buffer, $offset, 4);
            $offset += 4;
        }

        $totalLength = $offset + $payloadLen;
        if (strlen($buffer) < $totalLength) {
            break; // Esperar el resto del paquete TCP
        }

        $rawPayload = substr($buffer, $offset, $payloadLen);
        $buffer = substr($buffer, $totalLength);

        if ($isMasked) {
            $decoded = '';
            for ($i = 0; $i < $payloadLen; $i++) {
                $decoded .= $rawPayload[$i] ^ $maskKey[$i % 4];
            }
        } else {
            $decoded = $rawPayload;
        }

        $frames[] = [
            'opcode'  => $opcode,
            'payload' => $decoded
        ];
    }

    return $frames;
}

function sendJsonToClient(array $client, array $data): void {
    if (!is_resource($client['socket'])) return;
    $json = json_encode($data, JSON_UNESCAPED_UNICODE);
    if ($json !== false) {
        @fwrite($client['socket'], encodeWebSocketFrame($json, 0x1));
    }
}

function broadcastToBoard(array $clients, string $boardId, array $data, ?int $excludeClientId = null): void {
    $json = json_encode($data, JSON_UNESCAPED_UNICODE);
    if ($json === false) return;
    $frame = encodeWebSocketFrame($json, 0x1);

    foreach ($clients as $id => $client) {
        if ($excludeClientId !== null && $id === $excludeClientId) {
            continue;
        }
        if ($client['handshake'] && $client['board_id'] === $boardId && is_resource($client['socket'])) {
            @fwrite($client['socket'], $frame);
        }
    }
}

function broadcastRoomUsers(array $clients, string $boardId): void {
    if (empty($boardId)) return;

    $uniqueUsers = [];
    foreach ($clients as $id => $client) {
        if ($client['handshake'] && $client['board_id'] === $boardId && !empty($client['user_id'])) {
            $uid = $client['user_id'];
            $uniqueUsers[$uid] = [
                'id'   => $uid,
                'name' => $client['user_name'] ?: 'Participante',
                'role' => $client['user_role'] ?: 'ESTUDIANTE'
            ];
        }
    }

    broadcastToBoard($clients, $boardId, [
        'type'    => 'ROOM_USERS',
        'boardId' => $boardId,
        'users'   => array_values($uniqueUsers)
    ]);
}

function disconnectClient(array &$clients, int $clientId): void {
    if (!isset($clients[$clientId])) return;

    $boardId = $clients[$clientId]['board_id'];
    $userId  = $clients[$clientId]['user_id'];
    $socket  = $clients[$clientId]['socket'];

    if (is_resource($socket)) {
        @fclose($socket);
    }

    unset($clients[$clientId]);
    echo "[" . date('H:i:s') . "] Cliente #{$clientId} desconectado.\n";

    if (!empty($boardId)) {
        if (!empty($userId)) {
            broadcastToBoard($clients, $boardId, [
                'type'    => 'CURSOR_LEFT',
                'boardId' => $boardId,
                'userId'  => $userId
            ]);
        }
        broadcastRoomUsers($clients, $boardId);
    }
}

// ----------------------------------------------------------------------------
// BUCLE PRINCIPAL DE EVENTOS (NON-BLOCKING I/O MULTIPLEXING)
// ----------------------------------------------------------------------------
while (true) {
    $readSockets = [$serverSocket];
    foreach ($clients as $client) {
        if (is_resource($client['socket'])) {
            $readSockets[] = $client['socket'];
        }
    }

    $writeSockets  = null;
    $exceptSockets = null;

    $changed = @stream_select($readSockets, $writeSockets, $exceptSockets, 0, 200000);
    if ($changed === false) {
        continue;
    }

    // 1. Aceptar nuevas conexiones entrantes
    if (in_array($serverSocket, $readSockets, true)) {
        $newSocket = @stream_socket_accept($serverSocket, 0);
        if ($newSocket) {
            stream_set_blocking($newSocket, false);
            $clientId = (int)$newSocket;
            $clients[$clientId] = [
                'socket'    => $newSocket,
                'handshake' => false,
                'buffer'    => '',
                'user_id'   => null,
                'user_name' => 'Invitado',
                'user_role' => 'ESTUDIANTE',
                'board_id'  => null
            ];
            echo "[" . date('H:i:s') . "] Nueva conexion entrante (#{$clientId}).\n";
        }
        $serverKey = array_search($serverSocket, $readSockets, true);
        if ($serverKey !== false) {
            unset($readSockets[$serverKey]);
        }
    }

    // 2. Procesar datos de clientes existentes
    foreach ($readSockets as $socket) {
        $clientId = (int)$socket;
        if (!isset($clients[$clientId])) continue;

        $chunk = @fread($socket, 8192);
        if ($chunk === '' || $chunk === false) {
            disconnectClient($clients, $clientId);
            continue;
        }

        $clients[$clientId]['buffer'] .= $chunk;

        // Fase A: Completar HTTP Upgrade Handshake si aún no se ha hecho
        if (!$clients[$clientId]['handshake']) {
            $headerEndPos = strpos($clients[$clientId]['buffer'], "\r\n\r\n");
            if ($headerEndPos === false) {
                continue; // Esperar el final de las cabeceras HTTP
            }

            $rawHeaders = substr($clients[$clientId]['buffer'], 0, $headerEndPos + 4);
            $clients[$clientId]['buffer'] = substr($clients[$clientId]['buffer'], $headerEndPos + 4);

            if (performHandshake($socket, $rawHeaders)) {
                $clients[$clientId]['handshake'] = true;
                echo "[" . date('H:i:s') . "] Handshake WebSocket completado (#{$clientId}).\n";
            } else {
                disconnectClient($clients, $clientId);
                continue;
            }
        }

        // Fase B: Decodificar tramas WebSocket
        $frames = decodeWebSocketFrames($clients[$clientId]['buffer']);
        foreach ($frames as $frame) {
            $opcode = $frame['opcode'];

            // Opcode 0x8: Cierre de conexión
            if ($opcode === 0x8) {
                disconnectClient($clients, $clientId);
                break;
            }

            // Opcode 0x9: Ping de control -> Responder Pong (0xA)
            if ($opcode === 0x9) {
                @fwrite($socket, encodeWebSocketFrame($frame['payload'], 0xA));
                continue;
            }

            // Opcode 0x1: Mensaje de texto JSON
            if ($opcode === 0x1) {
                $message = json_decode($frame['payload'], true);
                if (!is_array($message) || empty($message['type'])) {
                    continue;
                }

                $type = $message['type'];

                // Latencia Ping/Pong de aplicación
                if ($type === 'PING') {
                    sendJsonToClient($clients[$clientId], [
                        'type'      => 'PONG',
                        'clientTs'  => $message['clientTs'] ?? null
                    ]);
                    continue;
                }

                // Autenticación y suscripción a sala de tablero
                if ($type === 'JOIN_BOARD') {
                    $token   = (string)($message['token'] ?? '');
                    $boardId = trim((string)($message['boardId'] ?? ''));
                    $decoded = decodeJwtToken($token);

                    if (!$decoded || empty($boardId)) {
                        sendJsonToClient($clients[$clientId], [
                            'type'    => 'ERROR',
                            'message' => 'Token JWT invalido o boardId ausente.'
                        ]);
                        continue;
                    }

                    $previousBoard = $clients[$clientId]['board_id'];
                    $clients[$clientId]['user_id']   = (string)$decoded['user_id'];
                    $clients[$clientId]['user_name'] = trim((string)($message['userName'] ?? 'Participante'));
                    $clients[$clientId]['user_role'] = (string)($decoded['role'] ?? 'ESTUDIANTE');
                    $clients[$clientId]['board_id']  = $boardId;

                    if (!empty($previousBoard) && $previousBoard !== $boardId) {
                        broadcastRoomUsers($clients, $previousBoard);
                    }

                    broadcastRoomUsers($clients, $boardId);
                    echo "[" . date('H:i:s') . "] Usuario {$clients[$clientId]['user_name']} unido a sala '{$boardId}'.\n";
                    continue;
                }

                // Salida explícita de una sala
                if ($type === 'LEAVE_BOARD') {
                    $oldBoard = $clients[$clientId]['board_id'];
                    $oldUser  = $clients[$clientId]['user_id'];
                    $clients[$clientId]['board_id'] = null;

                    if (!empty($oldBoard)) {
                        if (!empty($oldUser)) {
                            broadcastToBoard($clients, $oldBoard, [
                                'type'    => 'CURSOR_LEFT',
                                'boardId' => $oldBoard,
                                'userId'  => $oldUser
                            ], $clientId);
                        }
                        broadcastRoomUsers($clients, $oldBoard);
                    }
                    continue;
                }

                // Eventos colaborativos en tiempo real dentro de la sala
                $boardId = $clients[$clientId]['board_id'] ?? ($message['boardId'] ?? '');
                if (empty($boardId) || empty($clients[$clientId]['user_id'])) {
                    continue;
                }

                $allowedEvents = [
                    'CURSOR_MOVE',
                    'CARD_CREATED',
                    'CARD_UPDATED',
                    'CARD_MOVED',
                    'CARD_LOCKED',
                    'CARD_DELETED',
                    'CARD_COMMENT_ADDED',
                    'BOARD_CHAT_MESSAGE',
                    'USER_EXPELLED'
                ];

                if (in_array($type, $allowedEvents, true)) {
                    $message['boardId']  = $boardId;
                    $message['senderId'] = $clients[$clientId]['user_id'];
                    $message['senderName'] = $clients[$clientId]['user_name'];

                    broadcastToBoard($clients, $boardId, $message, $clientId);
                }
            }
        }
    }
}
?>