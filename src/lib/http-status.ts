import { msg } from '../i18n/msg';

export interface HttpStatus {
  code: number;
  /** Standard reason phrase; kept in English as it appears on the wire. */
  name: string;
  /** Short explanation, marked for translation. */
  info: string;
}

export const HTTP_STATUSES: HttpStatus[] = [
  { code: 100, name: 'Continue', info: msg('The server got the request headers; the client can send the body.') },
  { code: 101, name: 'Switching Protocols', info: msg('The server is switching protocols, for example to WebSocket.') },
  { code: 103, name: 'Early Hints', info: msg('Preload hints sent before the final response.') },
  { code: 200, name: 'OK', info: msg('The request succeeded.') },
  { code: 201, name: 'Created', info: msg('A new resource was created; the Location header usually points to it.') },
  { code: 202, name: 'Accepted', info: msg('The request was accepted for processing, which has not finished yet.') },
  { code: 204, name: 'No Content', info: msg('Success with no response body, common for DELETE and PUT.') },
  { code: 206, name: 'Partial Content', info: msg('Only part of the resource was sent, as asked by a Range header.') },
  { code: 301, name: 'Moved Permanently', info: msg('The resource has a new permanent URL. Clients may change POST to GET.') },
  { code: 302, name: 'Found', info: msg('Temporary redirect. Clients may change POST to GET.') },
  { code: 303, name: 'See Other', info: msg('Go to another URL with GET, typically after a form POST.') },
  { code: 304, name: 'Not Modified', info: msg('The cached copy is still valid; no body is sent.') },
  { code: 307, name: 'Temporary Redirect', info: msg('Temporary redirect that keeps the method and body.') },
  { code: 308, name: 'Permanent Redirect', info: msg('Permanent redirect that keeps the method and body.') },
  { code: 400, name: 'Bad Request', info: msg('The request is malformed: invalid syntax, JSON or parameters.') },
  { code: 401, name: 'Unauthorized', info: msg('Authentication is missing or invalid. Log in or send valid credentials.') },
  { code: 403, name: 'Forbidden', info: msg('The server knows who you are, but you are not allowed to do this.') },
  { code: 404, name: 'Not Found', info: msg('No resource exists at this URL, or it is hidden from you.') },
  { code: 405, name: 'Method Not Allowed', info: msg('The URL exists but does not support this HTTP method.') },
  { code: 406, name: 'Not Acceptable', info: msg('The server cannot produce a format listed in the Accept header.') },
  { code: 408, name: 'Request Timeout', info: msg('The client took too long to send the request.') },
  { code: 409, name: 'Conflict', info: msg('The request conflicts with the current state, such as a duplicate or an edit conflict.') },
  { code: 410, name: 'Gone', info: msg('The resource was removed on purpose and will not come back.') },
  { code: 411, name: 'Length Required', info: msg('A Content-Length header is required.') },
  { code: 412, name: 'Precondition Failed', info: msg('A condition such as If-Match failed, often a version check.') },
  { code: 413, name: 'Content Too Large', info: msg('The request body is bigger than the server accepts.') },
  { code: 414, name: 'URI Too Long', info: msg('The URL is longer than the server accepts.') },
  { code: 415, name: 'Unsupported Media Type', info: msg('The body format is not supported; check the Content-Type header.') },
  { code: 418, name: "I'm a teapot", info: msg('A joke from an April Fools\' RFC, sometimes used for requests a server refuses on purpose.') },
  { code: 422, name: 'Unprocessable Content', info: msg('The syntax is fine but the data fails validation.') },
  { code: 425, name: 'Too Early', info: msg('The server will not process a request that might be replayed.') },
  { code: 428, name: 'Precondition Required', info: msg('The server requires a conditional request, such as If-Match.') },
  { code: 429, name: 'Too Many Requests', info: msg('Rate limit reached. Wait, usually as long as Retry-After says.') },
  { code: 431, name: 'Request Header Fields Too Large', info: msg('The headers are too large, often because of big cookies.') },
  { code: 451, name: 'Unavailable For Legal Reasons', info: msg('Blocked for legal reasons.') },
  { code: 500, name: 'Internal Server Error', info: msg('Unexpected error on the server. Check the server logs.') },
  { code: 501, name: 'Not Implemented', info: msg('The server does not support this functionality.') },
  { code: 502, name: 'Bad Gateway', info: msg('A proxy or gateway got an invalid response from the server behind it.') },
  { code: 503, name: 'Service Unavailable', info: msg('The server is overloaded or down for maintenance; try again later.') },
  { code: 504, name: 'Gateway Timeout', info: msg('A proxy or gateway did not get a response in time from the server behind it.') },
  { code: 505, name: 'HTTP Version Not Supported', info: msg('The HTTP version of the request is not supported.') },
];

export function findStatuses(query: string, klass: number | null, translate: (s: string) => string = (s) => s): HttpStatus[] {
  const q = query.trim().toLowerCase();
  return HTTP_STATUSES.filter((s) => klass === null || Math.floor(s.code / 100) === klass).filter(
    (s) => !q || String(s.code).startsWith(q) || s.name.toLowerCase().includes(q) || translate(s.info).toLowerCase().includes(q),
  );
}
