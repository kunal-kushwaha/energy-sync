declare module "aws4" {
  export interface Request {
    host?: string;
    path?: string;
    method?: string;
    body?: string;
    headers?: Record<string, string>;
    region?: string;
    service?: string;
    accessKeyId?: string;
    secretAccessKey?: string;
  }
  function sign(request: Request): Request;
}
