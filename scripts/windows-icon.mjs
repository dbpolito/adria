import {readFileSync,writeFileSync} from 'node:fs'
import {Data,NtExecutable,NtExecutableResource,Resource} from 'resedit'

// Explorer, the taskbar and the notification tray use the same PE resource.
const exe=NtExecutable.from(readFileSync('adria.exe'))
const resources=NtExecutableResource.from(exe)
const png=readFileSync('deploy/adria-256.png')
const icon=Data.RawIconItem.from(png,256,256,32)
Resource.IconGroupEntry.replaceIconsForResource(resources.entries,101,1033,[icon])
resources.outputResource(exe)
const binary=Buffer.from(exe.generate())
const {entries}=NtExecutableResource.from(NtExecutable.from(binary))
if(!entries.some(e=>e.type===3 && Buffer.from(e.bin).equals(png))) throw Error('Missing Adria icon')
writeFileSync('adria.exe',binary)
