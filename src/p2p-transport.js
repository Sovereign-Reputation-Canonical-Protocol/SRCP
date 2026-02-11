/**
 * P2P Transport Layer for SRCP
 * WebRTC-based peer-to-peer communication with DID addressing
 * FIXED: Converts DIDs to PeerJS-compatible IDs (alphanumeric only)
 */

export class P2PTransport {
  constructor(identity) {
    this.identity = identity;
    this.myDID = identity.did;
    this.peers = new Map();           // DID -> Peer connection
    this.dataChannels = new Map();    // DID -> DataChannel
    this.messageHandlers = new Map(); // type -> handler function
    this.pendingMessages = [];
    this.peerConnection = null;
    this.signalingServer = 'wss://0.peerjs.com/peerjs';
    this.stunServers = [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' }
    ];
    // Map to track DID <-> PeerJS ID conversions
    this.didToPeerId = new Map();
    this.peerIdToDid = new Map();
  }

  /**
   * Convert DID to valid PeerJS ID
   * PeerJS only accepts alphanumeric IDs, so we strip the "did:srcp:" prefix
   * @param {string} did - Full DID (e.g., "did:srcp:abc123")
   * @returns {string} - PeerJS compatible ID (e.g., "abc123")
   */
  didToPeerJSId(did) {
    if (!did) return null;
    // Remove "did:srcp:" prefix and any colons
    const peerId = did.replace(/^did:srcp:/, '').replace(/:/g, '');
    this.didToPeerId.set(did, peerId);
    this.peerIdToDid.set(peerId, did);
    return peerId;
  }

  /**
   * Convert PeerJS ID back to DID format
   * @param {string} peerId - PeerJS ID
   * @returns {string} - Full DID
   */
  peerJSIdToDid(peerId) {
    if (!peerId) return null;
    // Check if we have it cached
    if (this.peerIdToDid.has(peerId)) {
      return this.peerIdToDid.get(peerId);
    }
    // Reconstruct DID
    const did = `did:srcp:${peerId}`;
    this.peerIdToDid.set(peerId, did);
    this.didToPeerId.set(did, peerId);
    return did;
  }

  /**
   * Initialize P2P transport - creates peer instance
   */
  async initialize() {
    return new Promise((resolve, reject) => {
      // Convert DID to PeerJS-compatible ID
      const myPeerId = this.didToPeerJSId(this.myDID);
      console.log(`🔄 Converting DID ${this.myDID} to PeerJS ID: ${myPeerId}`);
      
      // Create peer with converted ID
      this.peer = new Peer(myPeerId, {
        config: {
          iceServers: this.stunServers
        }
      });

      this.peer.on('open', (id) => {
        console.log('✓ P2P Transport ready.');
        console.log('  PeerJS ID:', id);
        console.log('  My DID:', this.myDID);
        this.setupPeerHandlers();
        resolve(this.myDID); // Return DID, not PeerJS ID
      });

      this.peer.on('error', (err) => {
        console.error('❌ Peer error:', err);
        reject(err);
      });
    });
  }

  /**
   * Setup incoming connection handlers
   */
  setupPeerHandlers() {
    // Handle incoming connections
    this.peer.on('connection', (conn) => {
      // conn.peer is the PeerJS ID, convert it to DID
      const remotePeerId = conn.peer;
      const remoteDID = this.peerJSIdToDid(remotePeerId);
      console.log('📥 Incoming connection from:', remoteDID, `(PeerJS ID: ${remotePeerId})`);
      
      conn.on('open', () => {
        this.handleNewConnection(remoteDID, conn);
      });

      conn.on('data', (data) => {
        this.handleIncomingMessage(remoteDID, data);
      });

      conn.on('close', () => {
        this.handleDisconnection(remoteDID);
      });

      conn.on('error', (err) => {
        console.error('Connection error with', remoteDID, err);
      });
    });

    // Handle incoming calls
    this.peer.on('call', (call) => {
      // call.peer is the PeerJS ID, convert it to DID
      const remotePeerId = call.peer;
      const remoteDID = this.peerJSIdToDid(remotePeerId);
      console.log('📞 Incoming call from:', remoteDID, `(PeerJS ID: ${remotePeerId})`);
      this.handleIncomingCall(call, remoteDID);
    });
  }

  /**
   * Connect to peer by DID
   */
  async connectToPeer(targetDID) {
    if (this.dataChannels.has(targetDID)) {
      console.log('Already connected to', targetDID);
      return this.dataChannels.get(targetDID);
    }

    // Convert DID to PeerJS ID for connection
    const targetPeerId = this.didToPeerJSId(targetDID);
    console.log(`📤 Connecting to ${targetDID} (PeerJS ID: ${targetPeerId})`);

    return new Promise((resolve, reject) => {
      const conn = this.peer.connect(targetPeerId, {
        reliable: true,
        serialization: 'json'
      });

      conn.on('open', () => {
        console.log('✓ Connected to', targetDID);
        this.handleNewConnection(targetDID, conn);
        resolve(conn);
      });

      conn.on('data', (data) => {
        this.handleIncomingMessage(targetDID, data);
      });

      conn.on('close', () => {
        this.handleDisconnection(targetDID);
      });

      conn.on('error', (err) => {
        console.error('Failed to connect to', targetDID, err);
        reject(err);
      });
    });
  }

  /**
   * Handle new connection established
   */
  handleNewConnection(remoteDID, conn) {
    this.dataChannels.set(remoteDID, conn);
    
    // Send any pending messages
    const pending = this.pendingMessages.filter(m => m.to === remoteDID);
    pending.forEach(msg => {
      this.sendMessage(msg.to, msg.type, msg.payload);
    });
    this.pendingMessages = this.pendingMessages.filter(m => m.to !== remoteDID);

    // Notify application
    this.emit('peer:connected', { did: remoteDID });
  }

  /**
   * Handle disconnection
   */
  handleDisconnection(remoteDID) {
    this.dataChannels.delete(remoteDID);
    this.emit('peer:disconnected', { did: remoteDID });
  }

  /**
   * Send message to peer
   */
  async sendMessage(targetDID, type, payload) {
    const message = {
      from: this.myDID,
      to: targetDID,
      type,
      payload,
      timestamp: Date.now(),
      signature: await this.identity.sign({ type, payload, timestamp: Date.now() })
    };

    let conn = this.dataChannels.get(targetDID);
    
    if (!conn || conn.open === false) {
      // Not connected, establish connection
      try {
        conn = await this.connectToPeer(targetDID);
      } catch (err) {
        console.error('Failed to connect to', targetDID);
        this.pendingMessages.push(message);
        return false;
      }
    }

    try {
      conn.send(message);
      return true;
    } catch (err) {
      console.error('Failed to send message:', err);
      this.pendingMessages.push(message);
      return false;
    }
  }

  /**
   * Handle incoming message
   */
  async handleIncomingMessage(remoteDID, data) {
    // Verify signature
    const { from, type, payload, signature } = data;
    
    // Get public key from identity system (would need to fetch from DHT/registry)
    // For now, trust the connection
    
    // Route to appropriate handler
    const handler = this.messageHandlers.get(type);
    if (handler) {
      await handler(remoteDID, payload);
    } else {
      console.warn('No handler for message type:', type);
    }

    this.emit('message:received', { from: remoteDID, type, payload });
  }

  /**
   * Register message handler
   */
  on(eventType, handler) {
    if (eventType.startsWith('message:')) {
      const messageType = eventType.split(':')[1];
      this.messageHandlers.set(messageType, handler);
    } else {
      // System events
      if (!this._eventHandlers) this._eventHandlers = new Map();
      if (!this._eventHandlers.has(eventType)) {
        this._eventHandlers.set(eventType, []);
      }
      this._eventHandlers.get(eventType).push(handler);
    }
  }

  /**
   * Emit event
   */
  emit(eventType, data) {
    if (!this._eventHandlers) return;
    const handlers = this._eventHandlers.get(eventType) || [];
    handlers.forEach(handler => handler(data));
  }

  /**
   * Initiate voice/video call
   */
  async call(targetDID, stream) {
    // Convert DID to PeerJS ID for call
    const targetPeerId = this.didToPeerJSId(targetDID);
    const call = this.peer.call(targetPeerId, stream);
    
    return new Promise((resolve, reject) => {
      call.on('stream', (remoteStream) => {
        console.log('Received remote stream from', targetDID);
        this.emit('call:stream', { did: targetDID, stream: remoteStream });
        resolve({ call, stream: remoteStream });
      });

      call.on('close', () => {
        console.log('Call ended with', targetDID);
        this.emit('call:ended', { did: targetDID });
      });

      call.on('error', (err) => {
        console.error('Call error:', err);
        reject(err);
      });
    });
  }

  /**
   * Handle incoming call
   */
  handleIncomingCall(call, remoteDID) {
    this.emit('call:incoming', {
      did: remoteDID,
      accept: async (localStream) => {
        call.answer(localStream);
        
        call.on('stream', (remoteStream) => {
          this.emit('call:stream', { did: remoteDID, stream: remoteStream });
        });

        call.on('close', () => {
          this.emit('call:ended', { did: remoteDID });
        });
      },
      reject: () => {
        call.close();
      }
    });
  }

  /**
   * Get list of connected peers
   */
  getConnectedPeers() {
    return Array.from(this.dataChannels.keys());
  }

  /**
   * Disconnect from peer
   */
  disconnectFrom(targetDID) {
    const conn = this.dataChannels.get(targetDID);
    if (conn) {
      conn.close();
      this.dataChannels.delete(targetDID);
    }
  }

  /**
   * Shutdown transport
   */
  shutdown() {
    this.dataChannels.forEach(conn => conn.close());
    this.dataChannels.clear();
    if (this.peer) {
      this.peer.destroy();
    }
  }
}
