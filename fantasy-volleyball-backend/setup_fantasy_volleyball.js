// ==========================================
// SETUP BASE DE DATOS - FANTASY VOLEIBOL
// Sistema de Mercado con Pujas y Cláusulas
// ==========================================

// 1. Conectar a la base de datos

// 2. Crear colecciones con validación de esquemas
// ==========================================

// Users Collection
db.createCollection("users", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["username", "email", "password", "country"],
      properties: {
        username: { bsonType: "string", minLength: 3, maxLength: 30 },
        email: { bsonType: "string", pattern: "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$" },
        password: { bsonType: "string", minLength: 6 },
        favoriteTeam: { bsonType: "objectId" },
        country: { bsonType: "string" },
        region: { bsonType: "string" },
        createdAt: { bsonType: "date" },
        updatedAt: { bsonType: "date" }
      }
    }
  }
});

// Teams Collection
db.createCollection("teams", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["name", "shortName", "city"],
      properties: {
        name: { bsonType: "string", minLength: 1 },
        shortName: { bsonType: "string", minLength: 2, maxLength: 5 },
        logo: { bsonType: "string" },
        city: { bsonType: "string" },
        founded: { bsonType: "number", minimum: 1800 },
        league: { bsonType: "objectId" },
        createdAt: { bsonType: "date" }
      }
    }
  }
});

// Players Collection
db.createCollection("players", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["name", "position", "team", "marketValue", "basePrice"],
      properties: {
        name: { bsonType: "string", minLength: 1 },
        position: { 
          bsonType: "string", 
          enum: ["LIB", "CEN", "OPP", "SET", "REC"] 
        },
        team: { bsonType: "objectId" },
        age: { bsonType: "number", minimum: 16, maximum: 50 },
        height: { bsonType: "number", minimum: 150, maximum: 220 },
        nationality: { bsonType: "string" },
        marketValue: { bsonType: "number", minimum: 0 },
        basePrice: { bsonType: "number", minimum: 0 },
        injured: { bsonType: "bool" },
        suspended: { bsonType: "bool" },
        // Estadísticas de la temporada
        seasonStats: {
          bsonType: "object",
          properties: {
            matchesPlayed: { bsonType: "number", minimum: 0 },
            totalPoints: { bsonType: "number", minimum: 0 },
            averagePoints: { bsonType: "number", minimum: 0 },
            kills: { bsonType: "number", minimum: 0 },
            blocks: { bsonType: "number", minimum: 0 },
            aces: { bsonType: "number", minimum: 0 },
            digs: { bsonType: "number", minimum: 0 },
            assists: { bsonType: "number", minimum: 0 },
            errors: { bsonType: "number", minimum: 0 },
            receptions: { bsonType: "number", minimum: 0 },
            positiveReceptions: { bsonType: "number", minimum: 0 },
            receptionEfficiency: { bsonType: "number", minimum: 0, maximum: 100 },
            excellentReceptions: { bsonType: "number", minimum: 0 },
            excellentReceptionPercentage: { bsonType: "number", minimum: 0, maximum: 100 }
          }
        },
        // Historial de precios
        priceHistory: {
          bsonType: "array",
          items: {
            bsonType: "object",
            properties: {
              price: { bsonType: "number" },
              date: { bsonType: "date" },
              reason: { bsonType: "string" } // "performance", "transfer", "injury", "market_update"
            }
          }
        },
        createdAt: { bsonType: "date" },
        updatedAt: { bsonType: "date" }
      }
    }
  }
});

// Leagues Collection
db.createCollection("leagues", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["name", "adminUser", "isPrivate", "maxParticipants", "startBudget", "status"],
      properties: {
        name: { bsonType: "string", minLength: 1 },
        description: { bsonType: "string" },
        adminUser: { bsonType: "objectId" },
        isPrivate: { bsonType: "bool" },
        inviteCode: { bsonType: "string" },
        maxParticipants: { bsonType: "number", enum: [12] },
        startBudget: { bsonType: "number", enum: [100000000] },
        // Configuraciones del mercado
        marketSettings: {
          bsonType: "object",
          properties: {
            dailyPlayersCount: { bsonType: "number", enum: [13] }, // 13 jugadores diarios
            auctionDuration: { bsonType: "number", enum: [24] }, // 24 horas
            clauseCooldown: { bsonType: "number", enum: [72] }, // 72 horas para usar cláusula
            instantSellPercentage: { bsonType: "number", enum: [50] }, // 50% valor inmediato
            leagueOfferVariation: { bsonType: "number", enum: [10] }, // ±10% oferta liga
            clauseMultiplier: { bsonType: "number", enum: [2] } // x2 al subir cláusula
          }
        },
        // Configuraciones generales
        settings: {
          bsonType: "object",
          properties: {
            enableCaptain: { bsonType: "bool" },
            enableBench: { bsonType: "bool" },
            enableCoach: { bsonType: "bool" },
            enableTransfers: { bsonType: "bool" },
            clausulaEnabled: { bsonType: "bool" }
          }
        },
        // Fechas importantes
        startDate: { bsonType: "date" },
        endDate: { bsonType: "date" },
        lastMarketUpdate: { bsonType: "date" },
        nextMarketUpdate: { bsonType: "date" },
        participants: { bsonType: "array", items: { bsonType: "objectId" } },
        status: { 
          bsonType: "string", 
          enum: ["pending", "active", "finished"] 
        },
        createdAt: { bsonType: "date" },
        updatedAt: { bsonType: "date" }
      }
    }
  }
});

// FantasyTeams Collection
db.createCollection("fantasyteams", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["user", "league", "teamName", "currentBudget"],
      properties: {
        user: { bsonType: "objectId" },
        league: { bsonType: "objectId" },
        teamName: { bsonType: "string", minLength: 1 },
        currentBudget: { bsonType: "number", minimum: 0 },
        totalValue: { bsonType: "number", minimum: 0 },
        // Plantilla del equipo (máximo 7 jugadores iniciales)
        squad: {
          bsonType: "object",
          properties: {
            opposites: { bsonType: "array", items: { bsonType: "objectId" } },
            liberos: { bsonType: "array", items: { bsonType: "objectId" } },
            middles: { bsonType: "array", items: { bsonType: "objectId" } },
            receivers: { bsonType: "array", items: { bsonType: "objectId" } },
            setters: { bsonType: "array", items: { bsonType: "objectId" } },
            coach: { bsonType: "objectId" },
            captain: { bsonType: "objectId" },
            bench: { bsonType: "array", items: { bsonType: "objectId" } }
          }
        },
        // Estadísticas del equipo
        totalPoints: { bsonType: "number", minimum: 0 },
        weeklyPoints: { bsonType: "number" },
        ranking: { bsonType: "number", minimum: 1 },
        createdAt: { bsonType: "date" },
        updatedAt: { bsonType: "date" }
      }
    }
  }
});

// PlayerOwnership - Relación jugador-propietario con fecha de adquisición
db.createCollection("playerownerships", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["player", "fantasyTeam", "league", "acquisitionDate", "acquisitionPrice"],
      properties: {
        player: { bsonType: "objectId" },
        fantasyTeam: { bsonType: "objectId" },
        league: { bsonType: "objectId" },
        acquisitionDate: { bsonType: "date" },
        acquisitionPrice: { bsonType: "number", minimum: 0 },
        canUseClause: { bsonType: "bool" }, // true después de 72h
        clauseEligibleDate: { bsonType: "date" }, // fecha cuando se puede usar cláusula
        createdAt: { bsonType: "date" }
      }
    }
  }
});

// PlayerClauses - Cláusulas personalizadas por jugador
db.createCollection("playerclauses", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["player", "fantasyTeam", "league", "clauseAmount", "initialClause"],
      properties: {
        player: { bsonType: "objectId" },
        fantasyTeam: { bsonType: "objectId" },
        league: { bsonType: "objectId" },
        clauseAmount: { bsonType: "number", minimum: 0 }, // cláusula actual
        initialClause: { bsonType: "number", minimum: 0 }, // valor mercado cuando se compró
        purchasePrice: { bsonType: "number", minimum: 0 }, // precio pagado por el jugador
        investedAmount: { bsonType: "number", minimum: 0 }, // dinero invertido en subir cláusula
        lastUpdated: { bsonType: "date" },
        createdAt: { bsonType: "date" }
      }
    }
  }
});

// MarketAuctions - Subastas diarias de la liga (13 jugadores)
db.createCollection("marketauctions", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["league", "player", "startDate", "endDate", "minimumBid", "status"],
      properties: {
        league: { bsonType: "objectId" },
        player: { bsonType: "objectId" },
        startDate: { bsonType: "date" },
        endDate: { bsonType: "date" },
        minimumBid: { bsonType: "number", minimum: 0 }, // valor de mercado del jugador
        currentHighestBid: { bsonType: "number", minimum: 0 },
        highestBidder: { bsonType: "objectId" }, // fantasyTeam
        totalBids: { bsonType: "number", minimum: 0 },
        status: { 
          bsonType: "string", 
          enum: ["active", "completed", "expired"] 
        },
        createdAt: { bsonType: "date" }
      }
    }
  }
});

// PlayerListings - Jugadores propios en venta
db.createCollection("playerlistings", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["player", "seller", "league", "listingType", "price", "status"],
      properties: {
        player: { bsonType: "objectId" },
        seller: { bsonType: "objectId" }, // fantasyTeam
        league: { bsonType: "objectId" },
        listingType: { 
          bsonType: "string", 
          enum: ["auction", "instant_sell", "clause"] 
        },
        price: { bsonType: "number", minimum: 0 },
        minimumBid: { bsonType: "number", minimum: 0 },
        currentHighestBid: { bsonType: "number", minimum: 0 },
        highestBidder: { bsonType: "objectId" },
        
        // Ofertas automáticas de la liga
        leagueOffer: {
          bsonType: "object",
          properties: {
            amount: { bsonType: "number", minimum: 0 },
            offerDate: { bsonType: "date" },
            variation: { bsonType: "number" } // % de variación sobre valor mercado
          }
        },
        
        endDate: { bsonType: "date" },
        status: { 
          bsonType: "string", 
          enum: ["active", "sold", "expired", "cancelled"] 
        },
        createdAt: { bsonType: "date" }
      }
    }
  }
});

// Matches Collection
db.createCollection("matches", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["homeTeam", "awayTeam", "matchday", "date", "status"],
      properties: {
        homeTeam: { bsonType: "objectId" },
        awayTeam: { bsonType: "objectId" },
        matchday: { bsonType: "number", minimum: 1 },
        date: { bsonType: "date" },
        status: { 
          bsonType: "string", 
          enum: ["scheduled", "live", "finished"] 
        },
        result: {
          bsonType: "object",
          properties: {
            homeScore: { bsonType: "number", minimum: 0, maximum: 5 },
            awayScore: { bsonType: "number", minimum: 0, maximum: 5 },
            sets: {
              bsonType: "array",
              items: {
                bsonType: "object",
                properties: {
                  homePoints: { bsonType: "number", minimum: 0 },
                  awayPoints: { bsonType: "number", minimum: 0 }
                }
              }
            }
          }
        },
        statistics: {
          bsonType: "object",
          properties: {
            duration: { bsonType: "number", minimum: 0 },
            attendance: { bsonType: "number", minimum: 0 }
          }
        },
        createdAt: { bsonType: "date" },
        updatedAt: { bsonType: "date" }
      }
    }
  }
});

// PlayerPerformances Collection
db.createCollection("playerperformances", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["player", "match", "matchday", "fantasyPoints"],
      properties: {
        player: { bsonType: "objectId" },
        match: { bsonType: "objectId" },
        matchday: { bsonType: "number", minimum: 1 },
        // Estadísticas del partido específico
        stats: {
          bsonType: "object",
          properties: {
            played: { bsonType: "bool" },
            minutesPlayed: { bsonType: "number", minimum: 0, maximum: 300 },
            kills: { bsonType: "number", minimum: 0 },
            blocks: { bsonType: "number", minimum: 0 },
            aces: { bsonType: "number", minimum: 0 },
            digs: { bsonType: "number", minimum: 0 },
            assists: { bsonType: "number", minimum: 0 },
            errors: { bsonType: "number", minimum: 0 },
            receptions: { bsonType: "number", minimum: 0 },
            positiveReceptions: { bsonType: "number", minimum: 0 },
            receptionEfficiency: { bsonType: "number", minimum: 0, maximum: 100 },
            excellentReceptions: { bsonType: "number", minimum: 0 },
            excellentReceptionPercentage: { bsonType: "number", minimum: 0, maximum: 100 },
            reception: { bsonType: "number", minimum: 0 },
            setting: { bsonType: "number", minimum: 0 }
          }
        },
        // Puntuación fantasy
        fantasyPoints: { bsonType: "number" },
        breakdown: {
          bsonType: "object",
          properties: {
            killPoints: { bsonType: "number" },
            blockPoints: { bsonType: "number" },
            acePoints: { bsonType: "number" },
            digPoints: { bsonType: "number" },
            assistPoints: { bsonType: "number" },
            errorPenalty: { bsonType: "number" },
            bonusPoints: { bsonType: "number" }
          }
        },
        createdAt: { bsonType: "date" }
      }
    }
  }
});

// Bids Collection - Todas las pujas del sistema
db.createCollection("bids", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["bidder", "amount", "timestamp", "bidType"],
      properties: {
        // Puede ser para subasta de mercado o jugador privado
        marketAuction: { bsonType: "objectId" }, // si es subasta de liga
        playerListing: { bsonType: "objectId" }, // si es jugador privado
        bidder: { bsonType: "objectId" }, // fantasyTeam
        amount: { bsonType: "number", minimum: 0 },
        bidType: { 
          bsonType: "string", 
          enum: ["market_auction", "player_listing", "clause_purchase"] 
        },
        timestamp: { bsonType: "date" },
        isActive: { bsonType: "bool" },
        isWinning: { bsonType: "bool" }
      }
    }
  }
});

// Transfers Collection - Historial de todas las transferencias
db.createCollection("transfers", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["player", "league", "transferType", "price", "status"],
      properties: {
        player: { bsonType: "objectId" },
        league: { bsonType: "objectId" },
        fromTeam: { bsonType: "objectId" }, // null si viene del mercado
        toTeam: { bsonType: "objectId" },
        transferType: { 
          bsonType: "string", 
          enum: ["market_purchase", "auction_win", "instant_sell", "clause_purchase", "initial_squad"] 
        },
        price: { bsonType: "number", minimum: 0 },
        // Referencias a las operaciones originales
        marketAuction: { bsonType: "objectId" },
        playerListing: { bsonType: "objectId" },
        bid: { bsonType: "objectId" },
        
        status: { 
          bsonType: "string", 
          enum: ["pending", "completed", "failed"] 
        },
        completedAt: { bsonType: "date" },
        createdAt: { bsonType: "date" }
      }
    }
  }
});

// Matchdays Collection
db.createCollection("matchdays", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["number", "name", "startDate", "endDate", "status"],
      properties: {
        number: { bsonType: "number", minimum: 1 },
        name: { bsonType: "string" },
        startDate: { bsonType: "date" },
        endDate: { bsonType: "date" },
        matches: { bsonType: "array", items: { bsonType: "objectId" } },
        status: { 
          bsonType: "string", 
          enum: ["upcoming", "active", "finished"] 
        },
        deadlineFormation: { bsonType: "date" },
        createdAt: { bsonType: "date" }
      }
    }
  }
});

// ==========================================
// 3. CREAR ÍNDICES PARA OPTIMIZACIÓN
// ==========================================

// Users indices
db.users.createIndex({ "email": 1 }, { unique: true });
db.users.createIndex({ "username": 1 }, { unique: true });
db.users.createIndex({ "country": 1 });

// Teams indices
db.teams.createIndex({ "name": 1 }, { unique: true });
db.teams.createIndex({ "shortName": 1 }, { unique: true });
db.teams.createIndex({ "league": 1 });

// Players indices
db.players.createIndex({ "team": 1 });
db.players.createIndex({ "position": 1 });
db.players.createIndex({ "marketValue": -1 });
db.players.createIndex({ "name": "text" });
db.players.createIndex({ "team": 1, "position": 1 });
db.players.createIndex({ "injured": 1 });
db.players.createIndex({ "suspended": 1 });

// Leagues indices
db.leagues.createIndex({ "adminUser": 1 });
db.leagues.createIndex({ "isPrivate": 1 });
db.leagues.createIndex({ "inviteCode": 1 }, { unique: true, sparse: true });
db.leagues.createIndex({ "status": 1 });
db.leagues.createIndex({ "participants": 1 });
db.leagues.createIndex({ "nextMarketUpdate": 1 });

// FantasyTeams indices
db.fantasyteams.createIndex({ "user": 1 });
db.fantasyteams.createIndex({ "league": 1 });
db.fantasyteams.createIndex({ "user": 1, "league": 1 }, { unique: true });
db.fantasyteams.createIndex({ "totalPoints": -1 });
db.fantasyteams.createIndex({ "league": 1, "totalPoints": -1 });

// PlayerOwnership indices
db.playerownerships.createIndex({ "player": 1 });
db.playerownerships.createIndex({ "fantasyTeam": 1 });
db.playerownerships.createIndex({ "league": 1 });
db.playerownerships.createIndex({ "player": 1, "league": 1 }, { unique: true });
db.playerownerships.createIndex({ "canUseClause": 1 });
db.playerownerships.createIndex({ "clauseEligibleDate": 1 });

// PlayerClauses indices
db.playerclauses.createIndex({ "player": 1 });
db.playerclauses.createIndex({ "fantasyTeam": 1 });
db.playerclauses.createIndex({ "league": 1 });
db.playerclauses.createIndex({ "player": 1, "fantasyTeam": 1, "league": 1 }, { unique: true });

// MarketAuctions indices
db.marketauctions.createIndex({ "league": 1 });
db.marketauctions.createIndex({ "player": 1 });
db.marketauctions.createIndex({ "status": 1 });
db.marketauctions.createIndex({ "endDate": 1 });
db.marketauctions.createIndex({ "league": 1, "status": 1 });
db.marketauctions.createIndex({ "league": 1, "endDate": 1 });

// PlayerListings indices
db.playerlistings.createIndex({ "player": 1 });
db.playerlistings.createIndex({ "seller": 1 });
db.playerlistings.createIndex({ "league": 1 });
db.playerlistings.createIndex({ "status": 1 });
db.playerlistings.createIndex({ "listingType": 1 });
db.playerlistings.createIndex({ "league": 1, "status": 1 });
db.playerlistings.createIndex({ "endDate": 1 });

// Matches indices
db.matches.createIndex({ "matchday": 1 });
db.matches.createIndex({ "date": 1 });
db.matches.createIndex({ "status": 1 });
db.matches.createIndex({ "homeTeam": 1 });
db.matches.createIndex({ "awayTeam": 1 });
db.matches.createIndex({ "matchday": 1, "status": 1 });

// PlayerPerformances indices
db.playerperformances.createIndex({ "player": 1 });
db.playerperformances.createIndex({ "match": 1 });
db.playerperformances.createIndex({ "matchday": 1 });
db.playerperformances.createIndex({ "player": 1, "matchday": 1 });
db.playerperformances.createIndex({ "match": 1, "player": 1 }, { unique: true });
db.playerperformances.createIndex({ "fantasyPoints": -1 });

// Bids indices
db.bids.createIndex({ "marketAuction": 1 });
db.bids.createIndex({ "playerListing": 1 });
db.bids.createIndex({ "bidder": 1 });
db.bids.createIndex({ "timestamp": -1 });
db.bids.createIndex({ "bidType": 1 });
db.bids.createIndex({ "isActive": 1 });
db.bids.createIndex({ "isWinning": 1 });

// Transfers indices
db.transfers.createIndex({ "player": 1 });
db.transfers.createIndex({ "league": 1 });
db.transfers.createIndex({ "fromTeam": 1 });
db.transfers.createIndex({ "toTeam": 1 });
db.transfers.createIndex({ "transferType": 1 });
db.transfers.createIndex({ "status": 1 });
db.transfers.createIndex({ "completedAt": 1 });
db.transfers.createIndex({ "league": 1, "completedAt": -1 });

// Matchdays indices
db.matchdays.createIndex({ "number": 1 }, { unique: true });
db.matchdays.createIndex({ "status": 1 });
db.matchdays.createIndex({ "startDate": 1 });
db.matchdays.createIndex({ "endDate": 1 });

// ==========================================
// 4. VERIFICAR CREACIÓN DE COLECCIONES
// ==========================================

print("\n=== COLECCIONES CREADAS ===");


print("\n=== ÍNDICES PRINCIPALES CREADOS ===");
db.users.getIndexes().forEach(index => print("users: " + JSON.stringify(index.key)));
db.players.getIndexes().forEach(index => print("players: " + JSON.stringify(index.key)));
db.leagues.getIndexes().forEach(index => print("leagues: " + JSON.stringify(index.key)));
db.fantasyteams.getIndexes().forEach(index => print("fantasyteams: " + JSON.stringify(index.key)));
db.playerownerships.getIndexes().forEach(index => print("playerownerships: " + JSON.stringify(index.key)));
db.marketauctions.getIndexes().forEach(index => print("marketauctions: " + JSON.stringify(index.key)));
db.playerlistings.getIndexes().forEach(index => print("playerlistings: " + JSON.stringify(index.key)));

print("\n=== SISTEMA DE MERCADO FANTASY VOLEIBOL CREADO EXITOSAMENTE ===");
print("📊 Total de colecciones: " + db.runCommand("listCollections").cursor.firstBatch.length);
print("🏐 Presupuesto inicial por usuario: 100,000,000");
print("👥 Máximo participantes por liga: 12");
print("🎯 Jugadores por plantilla inicial: 7");
print("⏰ Duración subastas diarias: 24 horas");
print("📈 Jugadores en subasta diaria: 13");
print("🔒 Cooldown para cláusulas: 72 horas");
print("⚖️ Cláusula inicial: Valor mercado en momento compra");
print("💰 Venta instantánea: 50% valor mercado");
print("📊 Variación ofertas liga: ±10%");
print("🚀 Multiplicador subida cláusula: x2");