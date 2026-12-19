'use strict'

// Checks the modpack channel and, when allowed, starts an unattended installation.
function startPack(packs, canInstall) {
    if (packs.snapshot().phase === 'ready' && canInstall() && !packs.busy()) return packs.apply()
}

async function atStartup(packs, canInstall) {
    await packs.init()
    return startPack(packs, canInstall)
}

module.exports={atStartup,startPack}
