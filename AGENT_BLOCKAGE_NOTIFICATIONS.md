# Agent Blockage Notifications Feature

## Overview

This feature implements push notifications to alert users when the remote agent (Roo Code) is blocked and requires user input or manual intervention. The notifications help users stay informed about the agent's state, especially when working in the background or when the Roo Code panel is not in focus.

## Architecture

### Components

1. **AgentBlockageNotificationService** (`src/services/notification/AgentBlockageNotificationService.ts`)
   - Core service responsible for showing notifications
   - Implements throttling to prevent notification spam
   - Categorizes notifications based on ask type (interactive, idle, resumable)

2. **Task Integration** (`src/core/task/Task.ts`)
   - Calls notification service when task enters blocked states
   - Integrated into the `ask()` method's state mutation logic

3. **Provider Integration** (`src/core/webview/ClineProvider.ts`)
   - Manages notification service lifecycle
   - Clears notification throttles when tasks complete, abort, or become active

4. **Internationalization** (`src/i18n/locales/en/common.json`)
   - Added notification messages for different blockage scenarios

## Notification Types

### Interactive Asks (Info Notifications)
Shown when the agent needs immediate user action:
- `followup` - Agent needs clarification or additional information
- `command` - Agent needs permission to execute a command
- `tool` - Agent needs permission to use a tool (read/write files, etc.)
- `browser_action_launch` - Agent needs permission to launch browser
- `use_mcp_server` - Agent needs permission to use MCP server

**Message**: "Roo Code needs your input to continue"

### Idle Asks (Warning Notifications)
Shown when the agent needs manual intervention or decision:
- `completion_result` - Task completed, awaiting user feedback
- `api_req_failed` - API request failed, needs retry decision
- `resume_completed_task` - Needs confirmation to resume completed task
- `mistake_limit_reached` - Too many errors, needs user guidance
- `auto_approval_max_req_reached` - Auto-approval limit reached

**Message**: "Roo Code needs manual intervention"

### Resumable Asks (Info Notifications)
Shown when the agent needs confirmation to resume:
- `resume_task` - Needs confirmation to resume a paused task

**Message**: "Roo Code is waiting for confirmation to resume"

## Key Features

### Throttling
- Notifications are throttled to prevent spam
- Same notification type for the same task won't show more than once per 5 seconds
- Different tasks can show notifications independently
- Different ask types on the same task can show notifications independently

### Automatic Cleanup
- Throttle is automatically cleared when:
  - Task becomes active again (user responds)
  - Task is completed
  - Task is aborted

### User Action
- Each notification includes an "Open Roo Code" button
- Clicking the button executes the `roo-code.plusButtonClicked` command
- This brings focus to the Roo Code panel

## Implementation Details

### Notification Flow

1. **Task enters blocked state**
   ```
   Task.ask() → isInteractiveAsk/isIdleAsk/isResumableAsk → 
   setTimeout (2s delay) → emit event → 
   provider.notifyAgentBlocked() → 
   notificationService.notifyAgentBlocked() → 
   vscode.window.showInformationMessage/showWarningMessage
   ```

2. **User responds or task completes**
   ```
   Task becomes active/completed/aborted → 
   provider event handler → 
   notificationService.clearThrottle() → 
   Ready for new notifications
   ```

### Code Locations

- **Service**: `src/services/notification/AgentBlockageNotificationService.ts`
- **Service Tests**: `src/services/notification/__tests__/AgentBlockageNotificationService.spec.ts`
- **Service Export**: `src/services/notification/index.ts`
- **Task Integration**: `src/core/task/Task.ts` (lines ~935, ~948, ~961)
- **Provider Integration**: `src/core/webview/ClineProvider.ts`
  - Import: line ~74
  - Property: line ~141
  - Initialization: line ~173
  - Method: lines ~2583-2585
  - Event handlers: lines ~213, ~218, ~251
- **Translations**: `src/i18n/locales/en/common.json` (lines ~153-158)

## Testing

Comprehensive unit tests are provided in:
`src/services/notification/__tests__/AgentBlockageNotificationService.spec.ts`

Tests cover:
- Different notification types (interactive, idle, resumable)
- Custom messages
- Throttling behavior
- Multiple tasks
- Multiple ask types
- Throttle clearing

## Future Enhancements

Potential improvements:
1. User preference to enable/disable notifications
2. Configurable throttle duration
3. Different notification sounds for different severity levels
4. Notification history/log
5. Desktop notifications (in addition to VS Code notifications)
6. Notification grouping for multiple blocked tasks

## Migration Notes

This is a new feature with no breaking changes. All existing functionality remains unchanged.
