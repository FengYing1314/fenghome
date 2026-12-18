"""管理员通过已认证的 HA WebSocket 请求宿主机的受限操作。"""
import asyncio
import json

from homeassistant.components import websocket_api
from homeassistant.helpers import config_validation as cv

DOMAIN = 'feng_containers'
CONFIG_SCHEMA = cv.empty_config_schema(DOMAIN)


async def _request(hass, connection, msg):
    data = {k: v for k, v in msg.items() if k != 'id'}
    data['type'] = msg['type'].split('/')[-1]
    try:
        async with asyncio.timeout(170 if data['type'] == 'control' else 25):
            reader, writer = await asyncio.open_unix_connection(
                hass.config.path('.feng-containers.sock'), limit=1024*1024
            )
            try:
                writer.write(json.dumps(data, ensure_ascii=False).encode() + b'\n')
                await writer.drain()
                result = json.loads(await reader.readline())
            finally:
                writer.close()
                await writer.wait_closed()
    except (OSError, TimeoutError, ValueError):
        result = {'error': 'unavailable'}
    connection.send_result(msg['id'], result)


@websocket_api.require_admin
@websocket_api.websocket_command({'type': 'feng_containers/list'})
@websocket_api.async_response
async def list_containers(hass, connection, msg):
    await _request(hass, connection, msg)


@websocket_api.require_admin
@websocket_api.websocket_command({
    'type': 'feng_containers/control', 'name': str, 'revision': str, 'operation': str,
})
@websocket_api.async_response
async def control_container(hass, connection, msg):
    await _request(hass, connection, msg)


@websocket_api.require_admin
@websocket_api.websocket_command({'type': 'feng_containers/hermes', 'request': dict})
@websocket_api.async_response
async def hermes(hass, connection, msg):
    await _request(hass, connection, msg)


@websocket_api.require_admin
@websocket_api.websocket_command({'type': 'feng_containers/codex'})
@websocket_api.async_response
async def codex(hass, connection, msg):
    await _request(hass, connection, msg)


async def async_setup(hass, config):
    websocket_api.async_register_command(hass, codex)
    websocket_api.async_register_command(hass, hermes)
    websocket_api.async_register_command(hass, list_containers)
    websocket_api.async_register_command(hass, control_container)
    return True
