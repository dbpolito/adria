async function credentials(name,op,session){
  const s=servers[name]
  const account=JSON.stringify([file,name,s.url,JSON.stringify(s.oauth)??""])
  const text=await io("auth",{op,account,value:session?JSON.stringify(session):""})
  if(!text) return null
  const data=JSON.parse(text)
  // Existing desktop sessions stored oauth2.Config and oauth2.Token.
  if(data.Config) return {...data.Token,client_id:data.Config.ClientID,client_secret:data.Config.ClientSecret,
    token_endpoint:data.Config.Endpoint.TokenURL,expires:data.Token.expiry?Date.parse(data.Token.expiry)/1000:0}
  return data
}
async function exchange(name,session,params){
  const headers={"Content-Type":"application/x-www-form-urlencoded",Accept:"application/json"}
  params.client_id=session.client_id
  params.resource=servers[name].url
  if(session.client_secret){
    if(session.method==="client_secret_post") params.client_secret=session.client_secret
    else headers.Authorization="Basic "+btoa(encodeURIComponent(session.client_id)+":"+encodeURIComponent(session.client_secret))
  }
  const reply=await http(session.token_endpoint,"POST",headers,form(params))
  check(reply.status===200,"Token exchange failed. Sign in again.")
  const data=JSON.parse(reply.body)
  check(data.access_token && (!data.token_type || data.token_type.toLowerCase()==="bearer"),"Expected an OAuth bearer token")
  session.access_token=data.access_token
  session.refresh_token=data.refresh_token??session.refresh_token
  session.expires=data.expires_in!=null?Number(await io("now"))+Number(data.expires_in):0
  await credentials(name,"put",session)
  return session
}
async function accessToken(name,session){
  if(session.expires && session.expires<=Number(await io("now"))+15){
    check(session.refresh_token,"Sign in required")
    await exchange(name,session,{grant_type:"refresh_token",refresh_token:session.refresh_token})
  }
  return session.access_token
}
async function metadata(urls){
  for(const url of urls){
    const reply=await http(url)
    if(reply.status===200) return JSON.parse(reply.body)
  }
  return null
}
async function authorize(name,challenge){
  const server=servers[name],resource=server.url
  const {origin,path}=endpoint(resource)
  const advertised=/resource_metadata="([^"]+)"/i.exec(challenge)
  const wellKnown=origin+"/.well-known/oauth-protected-resource"
  const prm=await metadata(advertised?[advertised[1]]:[wellKnown+path,wellKnown])
  if(prm){
    check(typeof prm.resource==="string" && (resource===prm.resource ||
      resource.startsWith(prm.resource.replace(/\/$/,"")+"/")),"OAuth resource mismatch")
  }
  const issuer=prm?.authorization_servers?.[0]??origin
  const auth=endpoint(issuer)
  const suffix=auth.path.replace(/\/$/,"")
  const meta=await metadata([auth.origin+"/.well-known/oauth-authorization-server"+suffix,
    auth.origin+"/.well-known/openid-configuration"+suffix,issuer.replace(/\/$/,"")+"/.well-known/openid-configuration"])
  check(meta && meta.issuer===issuer && meta.authorization_endpoint && meta.token_endpoint,"OAuth discovery failed. Check server support.")
  check(meta.code_challenge_methods_supported?.includes("S256"),"OAuth server must support PKCE S256")
  for(const url of [meta.authorization_endpoint,meta.token_endpoint,meta.registration_endpoint].filter(Boolean)){
    endpoint(url)
    check(url.startsWith("https://") || (resource.startsWith("http://127.0.0.1:") && url.startsWith(origin+"/")),"Unsafe OAuth endpoint")
  }
  const port=await io("listen",String(server.oauth?.callback_port??0))
  const redirect_uri="http://127.0.0.1:"+port+"/callback"
  const session={client_id:server.oauth?.client_id,token_endpoint:meta.token_endpoint}
  if(!session.client_id){
    check(meta.registration_endpoint,"This server needs an OAuth client ID.")
    const response=await http(meta.registration_endpoint,"POST",{"Content-Type":"application/json"},JSON.stringify({
      client_name:"Adria",redirect_uris:[redirect_uri],token_endpoint_auth_method:"none",
      grant_types:["authorization_code","refresh_token"],response_types:["code"]
    }))
    check([200,201].includes(response.status),"Automatic registration failed. Supply a client ID.")
    const registration=JSON.parse(response.body)
    check(registration.client_id,"Missing OAuth client ID")
    session.client_id=registration.client_id
    session.method=registration.token_endpoint_auth_method
    if(session.method!=="none") session.client_secret=registration.client_secret
  }
  const state=await io("random"),code_verifier=await io("random")
  const options={response_type:"code",client_id:session.client_id,redirect_uri,resource,state,
    code_challenge_method:"S256",code_challenge:await io("challenge",code_verifier)}
  const scope=/\bscope="([^"]+)"/i.exec(challenge)?.[1]??prm?.scopes_supported?.join(" ")
  if(scope) options.scope=scope
  if(meta.scopes_supported?.includes("offline_access") && !scope?.split(" ").includes("offline_access"))
    options.scope=scope?scope+" offline_access":"offline_access"
  const url=meta.authorization_endpoint+(meta.authorization_endpoint.includes("?")?"&":"?")+form(options)
  const reply=await io("browser",{url,state})
  const params=new URLSearchParams(reply)
  check(params.get("state")===state && params.get("code") && !params.has("error"),"Authorization declined")
  if(meta.authorization_response_iss_parameter_supported || params.has("iss")) check(params.get("iss")===issuer,"OAuth issuer mismatch")
  return await exchange(name,session,{grant_type:"authorization_code",code:params.get("code"),redirect_uri,code_verifier})
}
