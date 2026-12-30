import config from './docmd.config.json' with {type:'json'}

export default {
  ...config,
  url:'https://dbpolito.github.io/adria/',
  navigation:[
    config.navigation[0],
    {title:'Interactive demo',path:'https://dbpolito.github.io/adria/demo/'},
    ...config.navigation.slice(1)
  ]
}
