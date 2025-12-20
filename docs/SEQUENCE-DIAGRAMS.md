# Application Sequence Diagrams

This document contains Mermaid.js sequence diagrams for all major features in the Angular Flashcards application. These diagrams help visualize data flow and identify architectural inefficiencies.

> **Obsidian Users**: These diagrams render natively in Obsidian. Enable "Mermaid" in Settings → Core Plugins.

---

## Table of Contents

1. [Authentication Flow](#1-authentication-flow)
2. [Initial Data Loading](#2-initial-data-loading)
3. [Card CRUD Operations](#3-card-crud-operations)
4. [AI Card Generation](#4-ai-card-generation)
5. [AI Card Editing](#5-ai-card-editing)
6. [Offline Sync Flow](#6-offline-sync-flow)
7. [Grid Selection & Bulk Operations](#7-grid-selection--bulk-operations)
8. [Architectural Analysis](#8-architectural-analysis)

---

## 1. Authentication Flow

### Google OAuth Login

```mermaid
sequenceDiagram
    participant U as User
    participant LC as LoginComponent
    participant AS as AuthService
    participant BE as NestJS Backend
    participant G as Google OAuth
    participant AC as AuthCallbackComponent
    participant LS as LocalStorage

    U->>LC: Click "Sign in with Google"
    LC->>AS: signInWithGoogle()
    AS->>AS: Generate state with returnUrl
    AS->>BE: Redirect to GET /api/auth/google?state={returnUrl}
    BE->>G: Redirect to Google OAuth
    G->>U: Show Google login page
    U->>G: Enter credentials & consent
    G->>BE: Callback with auth code
    BE->>BE: Exchange code for tokens
    BE->>BE: Create/find user in DB
    BE->>BE: Generate JWT access token
    BE-->>AC: Redirect with #access_token={jwt}

    AC->>AC: Extract token from URL fragment
    AC->>AS: handleAuthCallback(token)
    AS->>LS: Store token in localStorage
    AS->>AS: Update tokenSignal
    AS->>BE: GET /api/auth/profile
    BE-->>AS: Return UserProfile
    AS->>AS: Update userSignal
    AS->>AS: Navigate to dashboard
```

### Auth Guard Check

```mermaid
sequenceDiagram
    participant R as Router
    participant AG as authGuard
    participant AS as AuthService
    participant LS as LocalStorage

    R->>AG: canActivate(route)
    AG->>AS: Check isInitialized signal

    alt Not initialized
        AG->>AS: Wait for initialization
        AS->>LS: Check for stored token
        AS->>AS: Update tokenSignal
    end

    AG->>AS: Check isAuthenticated signal

    alt Authenticated
        AG-->>R: Return true
    else Not authenticated
        AG->>AS: Store attempted URL
        AG->>R: Redirect to /login
        AG-->>R: Return false
    end
```

### Request Interceptor Flow

```mermaid
sequenceDiagram
    participant C as Component
    participant S as API Service
    participant AI as AuthInterceptor
    participant AS as AuthService
    participant BE as Backend

    C->>S: Make API call
    S->>AI: HTTP Request
    AI->>AS: Get token from signal

    alt Has token
        AI->>AI: Add Authorization header
        AI->>BE: Request with Bearer token
    else No token
        AI->>BE: Request without auth
    end

    BE-->>AI: Response

    alt 401 Unauthorized
        AI->>AS: Clear token & user
        AI->>AI: Navigate to /login
        AI-->>C: Return error
    else Success
        AI-->>C: Return response
    end
```

---

## 2. Initial Data Loading

### Dashboard Initialization

```mermaid
sequenceDiagram
    participant U as User
    participant FG as FlashcardGridComponent
    participant GS as GridService
    participant LSS as LocalStorageService
    participant DB as IndexedDB (Dexie)
    participant FS as FlashcardsService
    participant BE as NestJS Backend
    participant PG as PostgreSQL

    U->>FG: Navigate to /dashboard
    FG->>FG: ngOnInit()

    FG->>LSS: Initialize state
    LSS->>DB: Load cached flashcardSets
    DB-->>LSS: Return cached data (if any)
    LSS->>LSS: Update signals with cache

    par First time or refresh
        FG->>FS: getFlashcardSets()
        FS->>BE: GET /api/flashcards/sets
        BE->>PG: SELECT sets with cards
        PG-->>BE: Return sets[]
        BE-->>FS: FlashcardSetWithCards[]
        FS-->>FG: Response
        FG->>LSS: loadFromApi(sets)
        LSS->>DB: Store in IndexedDB
        LSS->>LSS: Update flashcardSets signal
    end

    FG->>GS: Access currentSet computed
    GS->>LSS: Read flashcardSets signal
    GS->>GS: Compute currentSet
    GS-->>FG: Current set data

    FG->>FG: Configure AG Grid
    FG->>FG: Set rowData from currentSetCards
    FG-->>U: Display flashcard grid
```

### Set Selection Flow

```mermaid
sequenceDiagram
    participant U as User
    participant GS as GridSidebarComponent
    participant GSV as GridService
    participant LSS as LocalStorageService
    participant AG as AG Grid

    U->>GS: Click on flashcard set
    GS->>LSS: setCurrentSetId(setId)
    LSS->>LSS: Update currentSetId signal
    LSS->>LSS: Persist to IndexedDB

    Note over GSV: Computed signals react
    GSV->>GSV: Recompute currentSet
    GSV->>GSV: Recompute currentSetCards

    GSV-->>AG: New rowData signal
    AG->>AG: Re-render grid with new cards
    AG-->>U: Display selected set cards
```

---

## 3. Card CRUD Operations

### Create New Card

```mermaid
sequenceDiagram
    participant U as User
    participant GT as GridToolbarComponent
    participant GS as GridService
    participant LSS as LocalStorageService
    participant DB as IndexedDB
    participant AG as AG Grid

    U->>GT: Click "Add Card"
    GT->>GS: addCard()

    GS->>GS: Generate temp_uuid
    GS->>GS: Create new Flashcard object

    GS->>LSS: Add card to current set
    LSS->>LSS: Update flashcardSets signal
    LSS->>DB: Persist updated set

    GS->>LSS: markDirty(setId)
    LSS->>DB: Add to dirtyItems table

    Note over AG: Signal reactivity
    GS->>GS: currentSetCards recomputes
    AG->>AG: Detect rowData change
    AG->>AG: Add new row
    AG-->>U: Display new empty card

    U->>AG: Edit card content
    AG->>GS: onCellValueChanged(event)
    GS->>LSS: Update card in state
    LSS->>DB: Persist changes
    GS->>LSS: markCardDirty(setId, cardId)
    LSS->>DB: Add to dirtyCards table
```

### Update Card

```mermaid
sequenceDiagram
    participant U as User
    participant AG as AG Grid
    participant GS as GridService
    participant LSS as LocalStorageService
    participant DB as IndexedDB

    U->>AG: Edit cell (front/back/difficulty)
    AG->>AG: Open cell editor
    U->>AG: Type new value
    U->>AG: Press Enter / blur

    AG->>GS: onCellValueChanged({colId, newValue, data})
    GS->>GS: Find card in currentSet
    GS->>GS: Update card property

    GS->>LSS: updateCard(setId, cardId, changes)
    LSS->>LSS: Update flashcardSets signal
    LSS->>DB: Persist updated set

    GS->>LSS: markCardDirty(setId, cardId)
    LSS->>DB: Add/update dirtyCards entry

    AG->>AG: Refresh cell display
    AG-->>U: Show updated value
```

### Delete Cards

```mermaid
sequenceDiagram
    participant U as User
    participant AG as AG Grid
    participant GT as GridToolbarComponent
    participant GS as GridService
    participant LSS as LocalStorageService
    participant DB as IndexedDB

    U->>AG: Select multiple cards (checkbox)
    AG->>GS: Update selectedRowsSignal
    GS->>GS: selectedCards computed updates
    GT->>GT: Show delete button (cards selected)

    U->>GT: Click "Delete Selected"
    GT->>GS: deleteSelectedCards()

    GS->>GS: Get selected card IDs
    GS->>LSS: Remove cards from set
    LSS->>LSS: Update flashcardSets signal
    LSS->>DB: Persist updated set

    GS->>LSS: markDirty(setId)
    LSS->>DB: Update dirtyItems

    GS->>GS: Clear selection
    AG->>AG: Remove rows from grid
    AG-->>U: Display updated grid
```

### Drag & Drop Reorder

```mermaid
sequenceDiagram
    participant U as User
    participant DD as DragDropCardsComponent
    participant GS as GridService
    participant LSS as LocalStorageService
    participant DB as IndexedDB

    U->>DD: Drag card to new position
    DD->>DD: Track drag start/end
    U->>DD: Drop card

    DD->>GS: reorderCards(oldIndex, newIndex)
    GS->>GS: Update position values
    GS->>LSS: Update card positions
    LSS->>LSS: Update flashcardSets signal
    LSS->>DB: Persist new order

    loop For each moved card
        GS->>LSS: markCardDirty(setId, cardId)
    end

    LSS->>DB: Update dirtyCards
    DD->>DD: Re-render card list
    DD-->>U: Display reordered cards
```

---

## 4. AI Card Generation

### Generate Mode Flow

```mermaid
sequenceDiagram
    participant U as User
    participant GT as GridToolbarComponent
    participant GS as GridService
    participant AC as AiChatComponent
    participant AIS as AiService
    participant BE as NestJS Backend
    participant AI as AI Provider (OpenAI/Anthropic)
    participant LSS as LocalStorageService
    participant DB as IndexedDB

    U->>GT: Toggle to "Generate" mode
    GT->>GS: setGridMode('generate')
    GS->>GS: Update gridMode signal
    AC->>AC: Show generate chat UI

    U->>AC: Type prompt "Create 10 cards about React hooks"
    U->>AC: Click Send

    AC->>AC: Add user message to chat history
    AC->>AIS: generateResponse(prompt, context, modelId)

    AIS->>BE: POST /api/ai/generate-flashcards
    Note right of BE: Request body:<br/>{prompt, context, model}

    BE->>BE: Build AI prompt with context
    BE->>AI: Send generation request
    AI->>AI: Generate flashcard content
    AI-->>BE: Return structured cards
    BE->>BE: Parse and validate cards
    BE-->>AIS: {message, cards[]}

    AIS-->>AC: Generation result
    AC->>AC: Display AI response in chat
    AC->>AC: Show "Add to Set" button

    U->>AC: Click "Add to Set"
    AC->>GS: addGeneratedCards(cards)

    loop For each generated card
        GS->>GS: Assign temp_uuid
        GS->>GS: Set position
    end

    GS->>LSS: Add cards to current set
    LSS->>LSS: Update flashcardSets signal
    LSS->>DB: Persist new cards

    GS->>LSS: markDirty(setId)
    LSS->>DB: Update dirtyItems

    GS-->>U: Cards appear in grid
```

### AI Model Selection

```mermaid
sequenceDiagram
    participant U as User
    participant AC as AiChatComponent
    participant AIS as AiService
    participant BE as NestJS Backend

    U->>AC: Open model selector
    AC->>AC: Show available models
    Note right of AC: Models:<br/>- gpt-4<br/>- claude-3-opus<br/>- llama-3-70b

    U->>AC: Select "claude-3-opus"
    AC->>AIS: Set selectedModelId

    Note over U,BE: Subsequent requests use selected model

    U->>AC: Send prompt
    AC->>AIS: generateResponse(prompt, context, 'claude-3-opus')
    AIS->>BE: POST with model: 'claude-3-opus'
    BE->>BE: Route to Anthropic API
```

---

## 5. AI Card Editing

### Edit Mode Flow

```mermaid
sequenceDiagram
    participant U as User
    participant AG as AG Grid
    participant GT as GridToolbarComponent
    participant GS as GridService
    participant AC as AiChatComponent
    participant AGS as AiGridService
    participant BE as NestJS Backend
    participant AI as AI Provider
    participant LSS as LocalStorageService
    participant DB as IndexedDB

    U->>AG: Select cards to edit
    AG->>GS: Update selectedRowsSignal

    U->>GT: Toggle to "Edit" mode
    GT->>GS: setGridMode('edit')
    GS->>GS: Update gridMode signal
    AC->>AC: Show edit chat UI
    AC->>AC: Display selected cards context

    U->>AC: Type "Make these cards more concise"
    U->>AC: Click Send

    AC->>AGS: generateGridUpdates(prompt, selectedCards, modelId)

    AGS->>BE: POST /api/ai/update-flashcards
    Note right of BE: Request body:<br/>{prompt, cards[], model}

    BE->>BE: Build edit prompt
    BE->>AI: Send update request
    AI->>AI: Process edits
    AI-->>BE: Return updated cards
    BE->>BE: Validate updates
    BE-->>AGS: {message, updates[]}

    AGS-->>AC: Update result
    AC->>AC: Display AI response
    AC->>AC: Show before/after diff

    U->>AC: Click "Apply Changes"
    AC->>AGS: applyUpdatesToLocalStorage(updates)

    loop For each update
        AGS->>LSS: updateCard(setId, cardId, changes)
        LSS->>DB: Persist update
        AGS->>LSS: markCardDirty(setId, cardId)
        LSS->>DB: Update dirtyCards
    end

    LSS->>LSS: Update flashcardSets signal
    AG->>AG: Refresh affected rows
    AG-->>U: Display updated cards
```

### Undo Operation

```mermaid
sequenceDiagram
    participant U as User
    participant GS as GridService
    participant LSS as LocalStorageService
    participant DB as IndexedDB
    participant AG as AG Grid

    Note over LSS,DB: Before any edit operation
    GS->>LSS: createUndoSnapshot(setId, operation)
    LSS->>LSS: Capture current set state
    LSS->>DB: Store in undoSnapshots (max 5)

    Note over U,AG: After edit operation

    U->>GS: Click Undo
    GS->>LSS: popUndoSnapshot(setId)
    LSS->>DB: Get latest snapshot
    DB-->>LSS: Previous state

    LSS->>LSS: Restore set from snapshot
    LSS->>LSS: Update flashcardSets signal
    LSS->>DB: Persist restored state

    GS->>LSS: markDirty(setId)
    LSS->>DB: Update dirtyItems

    AG->>AG: Refresh grid
    AG-->>U: Display previous state
```

---

## 6. Offline Sync Flow

### Dirty Tracking System

```mermaid
sequenceDiagram
    participant U as User
    participant GS as GridService
    participant LSS as LocalStorageService
    participant DB as IndexedDB

    Note over U,DB: User makes changes while online or offline

    U->>GS: Create/Update/Delete card
    GS->>LSS: Modify state
    LSS->>LSS: Update flashcardSets signal
    LSS->>DB: Persist to flashcardSets table

    GS->>LSS: markDirty(setId)
    LSS->>DB: INSERT INTO dirtyItems
    Note right of DB: {itemId, type: 'set', timestamp}

    GS->>LSS: markCardDirty(setId, cardId)
    LSS->>DB: INSERT INTO dirtyCards
    Note right of DB: {setId, cardId, timestamp}

    Note over LSS,DB: Dirty items accumulate until sync
```

### Batch Sync Operation

```mermaid
sequenceDiagram
    participant U as User
    participant FSV as FlashcardService
    participant LSS as LocalStorageService
    participant DB as IndexedDB
    participant FS as FlashcardsService
    participant BE as NestJS Backend
    participant PG as PostgreSQL

    U->>FSV: Trigger sync (manual or auto)
    FSV->>LSS: getDirtyItems()
    LSS->>DB: SELECT * FROM dirtyItems
    DB-->>LSS: Dirty item list

    FSV->>LSS: getDirtyCards()
    LSS->>DB: SELECT * FROM dirtyCards
    DB-->>LSS: Dirty card list

    alt No dirty items
        FSV-->>U: "Already in sync"
    else Has dirty items
        FSV->>FSV: Build sync payload
        Note right of FSV: Only include dirty sets/cards

        FSV->>FS: syncFlashcards(payload)
        FS->>BE: POST /api/flashcards/sync
        Note right of BE: Batch create/update request

        BE->>BE: Process each set
        loop For each dirty set
            BE->>PG: UPSERT set
            loop For each dirty card
                BE->>PG: UPSERT card
            end
        end

        PG-->>BE: Confirm writes
        BE->>BE: Replace temp_uuids with real IDs
        BE-->>FS: Updated sets with real IDs
        FS-->>FSV: Sync response

        FSV->>LSS: updateFromSync(response)
        LSS->>LSS: Replace temp IDs in state
        LSS->>DB: Update flashcardSets

        FSV->>LSS: clearDirtyItems()
        LSS->>DB: DELETE FROM dirtyItems
        LSS->>DB: DELETE FROM dirtyCards

        FSV-->>U: "Sync complete"
    end
```

### Conflict Resolution

```mermaid
sequenceDiagram
    participant U as User
    participant FSV as FlashcardService
    participant LSS as LocalStorageService
    participant BE as NestJS Backend
    participant PG as PostgreSQL

    Note over U,PG: Scenario: Local changes + server has newer data

    U->>FSV: Trigger sync
    FSV->>BE: POST /api/flashcards/sync

    BE->>PG: Check existing data
    PG-->>BE: Return current state

    alt Server data is newer
        BE->>BE: Compare timestamps
        BE-->>FSV: Return conflict response
        FSV->>LSS: handleConflict(local, server)

        Note over LSS: Current behavior: Server wins
        LSS->>LSS: Accept server version
        LSS->>LSS: Update flashcardSets signal
    else Local data is newer
        BE->>PG: Apply local changes
        PG-->>BE: Confirm
        BE-->>FSV: Return success
    end
```

### Orphan Cleanup

```mermaid
sequenceDiagram
    participant APP as App Init
    participant LSS as LocalStorageService
    participant DB as IndexedDB

    APP->>LSS: Initialize
    LSS->>DB: Load flashcardSets
    LSS->>DB: Load dirtyItems
    LSS->>DB: Load dirtyCards

    LSS->>LSS: Check for orphans

    loop For each dirty item
        alt Set no longer exists
            LSS->>DB: DELETE orphan from dirtyItems
        end
    end

    loop For each dirty card
        alt Card no longer exists
            LSS->>DB: DELETE orphan from dirtyCards
        end
    end

    LSS->>LSS: Update signals
    LSS-->>APP: Clean state ready
```

---

## 7. Grid Selection & Bulk Operations

### Multi-Select Flow

```mermaid
sequenceDiagram
    participant U as User
    participant AG as AG Grid
    participant GS as GridService
    participant GT as GridToolbarComponent
    participant AC as AiChatComponent

    U->>AG: Click checkbox on row
    AG->>AG: Update internal selection
    AG->>GS: Fire selectionChanged event
    GS->>GS: Update selectedRowsSignal

    Note over GS: Computed signals react
    GS->>GS: selectedCards recomputes
    GS->>GS: hasSelection recomputes

    GT->>GT: React to hasSelection
    GT->>GT: Show bulk action buttons

    AC->>AC: React to selectedCards
    AC->>AC: Update context display

    U->>AG: Shift+Click for range select
    AG->>AG: Add range to selection
    AG->>GS: Fire selectionChanged
    GS->>GS: Update selectedRowsSignal

    U->>AG: Ctrl+A for select all
    AG->>AG: Select all rows
    AG->>GS: Fire selectionChanged
    GS->>GS: Update with all cards
```

### Bulk Delete Flow

```mermaid
sequenceDiagram
    participant U as User
    participant GT as GridToolbarComponent
    participant GS as GridService
    participant LSS as LocalStorageService
    participant DB as IndexedDB
    participant AG as AG Grid

    U->>GT: Click "Delete Selected"
    GT->>GT: Show confirmation dialog
    U->>GT: Confirm delete

    GT->>GS: deleteSelectedCards()
    GS->>GS: Get selectedCards from signal
    GS->>LSS: createUndoSnapshot(setId, 'bulk_delete')
    LSS->>DB: Store snapshot

    loop For each selected card
        GS->>GS: Remove from set
    end

    GS->>LSS: Update flashcardSets
    LSS->>LSS: Update signal
    LSS->>DB: Persist changes

    GS->>LSS: markDirty(setId)
    LSS->>DB: Update dirtyItems

    GS->>GS: Clear selection
    AG->>AG: Remove rows
    AG-->>U: Display updated grid
```

---

## 8. Architectural Analysis

### Identified Inefficiencies

```mermaid
flowchart TD
    subgraph "Potential Issues"
        A[🔴 Double Data Loading] --> A1[Cache read + API fetch on every dashboard load]
        B[🟡 No Request Deduplication] --> B1[Multiple components may trigger same API call]
        C[🟡 Full Set Sync] --> C1[Entire set synced even for single card change]
        D[🟢 Missing Optimistic UI] --> D1[Some operations wait for sync before showing result]
    end
```

### Current Data Flow Issues

```mermaid
sequenceDiagram
    participant FG as FlashcardGridComponent
    participant LSS as LocalStorageService
    participant DB as IndexedDB
    participant FS as FlashcardsService
    participant BE as Backend

    Note over FG,BE: ISSUE: Dual Loading on Dashboard Init

    FG->>LSS: Load from cache
    LSS->>DB: Read IndexedDB
    DB-->>LSS: Cached data
    LSS-->>FG: Display cached

    FG->>FS: Fetch from API (always)
    FS->>BE: GET /api/flashcards/sets
    BE-->>FS: Fresh data
    FS-->>FG: Update state

    Note right of FG: Both operations happen<br/>even if cache is fresh
```

### Recommended Optimizations

```mermaid
flowchart LR
    subgraph "Current Flow"
        A1[Load Cache] --> A2[Always Fetch API]
        A2 --> A3[Replace Cache]
    end

    subgraph "Optimized Flow"
        B1[Load Cache] --> B2{Cache Valid?}
        B2 -->|Yes| B3[Use Cache]
        B2 -->|No| B4[Fetch API]
        B4 --> B5[Update Cache]
        B3 --> B6[Background Refresh]
    end
```

### Request Flow Analysis

```mermaid
sequenceDiagram
    participant C as Component
    participant S1 as Service 1
    participant S2 as Service 2
    participant BE as Backend

    Note over C,BE: ISSUE: No Request Deduplication

    par Parallel Initialization
        C->>S1: getData()
        S1->>BE: GET /api/data
    and
        C->>S2: getData()
        S2->>BE: GET /api/data
    end

    BE-->>S1: Response
    BE-->>S2: Same Response

    Note right of BE: Duplicate requests<br/>for same data
```

### Sync Optimization Opportunity

```mermaid
sequenceDiagram
    participant GS as GridService
    participant LSS as LocalStorageService
    participant FS as FlashcardsService
    participant BE as Backend

    Note over GS,BE: CURRENT: Full Set Sync
    GS->>LSS: Update single card
    GS->>FS: syncToBackend()
    FS->>BE: POST entire set
    Note right of BE: Sends all cards<br/>even if only 1 changed

    Note over GS,BE: OPTIMIZED: Granular Card Sync
    GS->>LSS: Update single card
    GS->>FS: syncCard(cardId)
    FS->>BE: PUT /api/flashcards/card/{id}
    Note right of BE: Only affected card<br/>is transmitted
```

---

## Summary

### Flow Complexity by Feature

| Feature | Components Involved | API Calls | IndexedDB Ops | Complexity |
|---------|---------------------|-----------|---------------|------------|
| Auth Login | 4 | 2 | 1 | Medium |
| Load Dashboard | 5 | 1-2 | 3 | High |
| Create Card | 4 | 0 (deferred) | 3 | Low |
| Edit Card | 3 | 0 (deferred) | 2 | Low |
| AI Generate | 5 | 1 | 3 | Medium |
| AI Edit | 5 | 1 | 3+ | Medium |
| Batch Sync | 4 | 1 | 4 | High |

### Key Architectural Decisions

1. **Offline-First**: All changes persist locally before syncing
2. **Signal-Based State**: Reactive updates via Angular signals
3. **Dirty Tracking**: Efficient sync by tracking only changed items
4. **Optimistic UI**: Grid updates immediately, sync happens later
5. **Undo Support**: Snapshot-based undo for destructive operations

### Improvement Recommendations

1. **Add Cache Validation**: Check cache freshness before API fetch
2. **Implement Request Deduplication**: Use RxJS shareReplay or similar
3. **Granular Card Sync**: Sync individual cards instead of full sets
4. **Add ETag Support**: Use conditional requests for efficiency
5. **Background Sync**: Sync on schedule rather than on every change
