import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/** The rules these tables rely on are in docs/DATA-MODEL.md. */
export default defineSchema({
  admins: defineTable({
    disabledAt: v.optional(v.number()),
    name: v.string(),
    nameKey: v.string(),
    pinHash: v.string(),
    pinSalt: v.string(),
    role: v.union(v.literal("super"), v.literal("event")),
  }).index("by_name_key", ["nameKey"]),

  adventureLogs: defineTable({
    assignmentId: v.id("assignments"),
    eventId: v.id("events"),
    isHidden: v.boolean(),
    photoId: v.optional(v.id("_storage")),
    text: v.string(),
    updatedAt: v.number(),
  })
    .index("by_event", ["eventId"])
    .index("by_assignment", ["assignmentId"]),

  /** One row per angel and track, made with the player. v1 has track 1 only. */
  assignments: defineTable({
    angelId: v.id("players"),
    eventId: v.id("events"),
    missionId: v.optional(v.id("missions")),
    track: v.number(),
    wardId: v.optional(v.id("players")),
  })
    .index("by_event_track", ["eventId", "track"])
    .index("by_angel", ["angelId", "track"])
    .index("by_mission", ["missionId"]),

  eventAdmins: defineTable({
    adminId: v.id("admins"),
    eventId: v.id("events"),
  })
    .index("by_event", ["eventId", "adminId"])
    .index("by_admin", ["adminId"]),

  events: defineTable({
    /** Takes effect only while that person ties for first. */
    championId: v.optional(v.id("players")),
    /** Set only while finished: the players are shut out until it is unset. */
    closedAt: v.optional(v.number()),
    code: v.string(),
    description: v.string(),
    /** Absent: no limit. */
    maxGuessesPerTarget: v.optional(v.number()),
    name: v.string(),
    /** Grows with every saved pairing, so a stale save is refused. */
    pairingVersion: v.number(),
    status: v.union(
      v.literal("draft"),
      v.literal("active"),
      v.literal("reveal"),
      v.literal("finished")
    ),
  }).index("by_code", ["code"]),

  guesses: defineTable({
    eventId: v.id("events"),
    guesserId: v.id("players"),
    isHidden: v.boolean(),
    reason: v.string(),
    roundId: v.id("rounds"),
    targetId: v.id("players"),
    updatedAt: v.number(),
  })
    .index("by_event", ["eventId"])
    .index("by_round_guesser", ["roundId", "guesserId"])
    .index("by_guesser", ["guesserId"])
    .index("by_target", ["targetId"]),

  loginGuards: defineTable({
    fails: v.number(),
    key: v.string(),
    lockedUntil: v.number(),
  }).index("by_key", ["key"]),

  /**
   * A card of the library, copied from an event's card. 🚨 Anyone may read it
   * without signing in. Its picture is the same file as its copies have.
   */
  missionSetCards: defineTable({
    body: v.string(),
    imageId: v.optional(v.id("_storage")),
    setId: v.id("missionSets"),
    title: v.string(),
  })
    .index("by_set", ["setId"])
    .index("by_image", ["imageId"]),

  /** Cards that a manager shared, for any event to take. Newest first. */
  missionSets: defineTable({
    /** How many `missionSetCards` it has, so that a list need not read them. */
    cardCount: v.number(),
    description: v.string(),
    name: v.string(),
    /** At most one of the two. Neither, or a row that is gone: super admins only. */
    ownerAdminId: v.optional(v.id("admins")),
    ownerPlayerId: v.optional(v.id("players")),
  }),

  missions: defineTable({
    body: v.string(),
    eventId: v.id("events"),
    imageId: v.optional(v.id("_storage")),
    title: v.string(),
  })
    .index("by_event", ["eventId"])
    .index("by_image", ["imageId"]),

  players: defineTable({
    avatarId: v.optional(v.id("_storage")),
    /** May be false only while `hasLeft`. */
    countsInScore: v.boolean(),
    displayKey: v.optional(v.string()),
    /** Absent: others see `name`. */
    displayName: v.optional(v.string()),
    eventId: v.id("events"),
    hasLeft: v.boolean(),
    /** Manages the event as well, signed in as the player they are. */
    isOrganizer: v.optional(v.boolean()),
    linkCode: v.string(),
    name: v.string(),
    nameKey: v.string(),
    pinCipher: v.string(),
  })
    .index("by_event", ["eventId"])
    .index("by_link_code", ["linkCode"])
    .index("by_name_key", ["nameKey"])
    .index("by_display_key", ["displayKey"]),

  /** Made by 「開始揭曉」, deleted by 「返回」. */
  reveals: defineTable({
    eventId: v.id("events"),
    /** Set when something is first shown, and never unset. */
    everRevealed: v.boolean(),
    guessOrder: v.array(
      v.object({
        guessIds: v.array(v.id("guesses")),
        roundId: v.id("rounds"),
      })
    ),
    shown: v.number(),
    stage: v.number(),
    truthOrder: v.array(v.id("players")),
    view: v.union(v.literal("single"), v.literal("all")),
  }).index("by_event", ["eventId"]),

  rounds: defineTable({
    /** Not included. */
    endsAt: v.number(),
    eventId: v.id("events"),
    number: v.number(),
    pointsCorrect: v.number(),
    pointsDecoy: v.number(),
    pointsRecognised: v.number(),
    startsAt: v.number(),
  }).index("by_event", ["eventId", "number"]),

  /** Exactly one of `adminId` and `playerId`. */
  sessions: defineTable({
    adminId: v.optional(v.id("admins")),
    playerId: v.optional(v.id("players")),
    tokenHash: v.string(),
  })
    .index("by_token", ["tokenHash"])
    .index("by_admin", ["adminId"])
    .index("by_player", ["playerId"]),
});
