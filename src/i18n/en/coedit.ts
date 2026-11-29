import { registerMessages } from '../index'

/**
 * English text for the Connect AI agent dialog (#37). Lives in its own lazy
 * chunk alongside CoeditDialog so the startup bundle stays unchanged.
 */
export const coeditMessages = {
  'coedit.rememberPairing': 'Remember this project in this browser',
  'coedit.trustBrowser': 'Trust this browser until the bridge restarts',
  'coedit.trustOtherBridge':
    'Revoke the saved browser trust before trusting a different bridge port.',
  'coedit.trustInfo':
    'Browser trust for bridge port {port}. Projects never connect automatically. A bridge restart requires the pairing token again.',
  'coedit.connectTrusted': 'Connect this project read-only',
  'coedit.revokeBrowser': 'Revoke browser trust',
  'coedit.removeBrowserTrustLocally': 'Remove from this browser only',
  'coedit.trustFailed':
    'Connected, but browser trust could not be saved. Check your browser storage and bridge version.',
  'coedit.trustStatus.enrollmentUnconfirmed':
    'The bridge did not confirm browser trust. Try connecting once. If that fails, revoke the saved trust, or restart the bridge and remove it before setting it up again.',
  'coedit.trustStatus.revoked': 'Browser trust revoked on the bridge.',
  'coedit.trustStatus.unconfirmed':
    'Could not confirm revocation. Retry with the bridge running or restart it to invalidate trust.',
  'coedit.trustStatus.localOnly':
    'Removed from this browser only. Bridge revocation was not confirmed; restart the bridge to invalidate trust.',
  'coedit.trustStatus.removeFailed': 'Could not remove browser trust from browser storage.',
  'coedit.resumeRemembered': 'Reconnect read-only',
  'coedit.forgetPairing': 'Remove pairing from this browser only',
  'coedit.disconnectAndForget': 'Disconnect and forget',
  'coedit.rememberFailed':
    'Connected, but the pairing could not be saved. Check your browser storage and bridge version.',
  'coedit.title': 'Connect AI agent',
  'coedit.close': 'Close',
  'coedit.intro':
    'Pair a local agent (such as Hermes Agent) through the local bridge so it can read this project and propose edits while your map stays open.',
  'coedit.port': 'Bridge port',
  'coedit.token': 'Pairing token',
  'coedit.tokenPlaceholder': 'Paste token from npm run bridge',
  'coedit.modeLabel': 'Access level',
  'coedit.mode.readOnly': 'Read-only (agent can read and search this map)',
  'coedit.mode.approveWrites': 'Approve writes (review batches before applying)',
  'coedit.connect': 'Connect',
  'coedit.connecting': 'Connecting…',
  'coedit.disconnect': 'Disconnect',
  'coedit.hermesTip': 'Start the local bridge in your repo or Hermes config with npm run bridge.',
  'coedit.hermesConfigSummary': 'Hermes Agent config (~/.hermes/config.yaml)',
  'coedit.connectedTo': 'Connected to {agent} on port {port} for “{project}”.',
  'coedit.pendingTitle': 'Pending proposals',
  'coedit.noPending': 'No pending edit batches from the agent.',
  'coedit.approve': 'Approve & apply',
  'coedit.reject': 'Reject',
  'coedit.keepMine': 'Keep mine',
  'coedit.takeAgent': 'Take agent’s',
  'coedit.conflictTitle': 'Conflict on {node} ({field}):',
  'coedit.conflictValues': 'Yours: “{current}” · Agent: “{proposed}”',
  'coedit.conflictDeleted': 'Removed in this map since the agent read it.',
  'coedit.batchErrors': 'Could not apply some changes: {errors}',
  'coedit.resolvedKeepMine': 'Selected: Keep mine',
  'coedit.resolvedTakeAgent': 'Selected: Take agent’s',
  'coedit.activityTitle': 'Agent activity',
  'coedit.noActivity': 'No agent batches have been applied yet.',
  'coedit.nodesAffected.one': '{count} node touched',
  'coedit.nodesAffected.other': '{count} nodes touched',
  'coedit.undo': 'Undo agent change',
  'coedit.undoneTag': 'Undone',
  'coedit.undoConflict': 'You edited one or more of these nodes after the agent batch was applied.',
  'coedit.forceUndo': 'Force undo',
  'coedit.op.addNode': 'Add “{title}” under {parent}',
  'coedit.op.renameNode': 'Rename {node} → “{title}”',
  'coedit.op.moveNode': 'Move {node} under {parent}',
  'coedit.proposedNotes': 'Proposed notes:',
  'coedit.emptyNotes': 'Empty',
  'coedit.op.updateNotes': 'Update notes on {node}',
  'coedit.error.invalid_port': 'Enter a valid port between 1 and 65535.',
  'coedit.error.empty_token': 'Enter the pairing token shown by the local bridge.',
  'coedit.error.no_project': 'Open a project before connecting an agent.',
  'coedit.error.invalid_token': 'Pairing token was rejected by the local bridge.',
  'coedit.error.browser_trust_invalid':
    'The bridge could not verify browser trust. Pair with the token again.',
  'coedit.error.already_paired': 'Another browser tab is already paired with this bridge.',
  'coedit.error.connection_failed': 'Could not connect to the bridge on 127.0.0.1.',
} as const

registerMessages(coeditMessages)
