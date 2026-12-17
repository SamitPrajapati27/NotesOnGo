declare module "js-yaml" {
  export const FAILSAFE_SCHEMA: object;
  export function dump(value:unknown,options:{lineWidth:number}):string;
  export function load(source:string,options:{schema:object}):unknown;
}
