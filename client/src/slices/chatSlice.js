import { createSlice } from '@reduxjs/toolkit';

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    conversations: [],
    messagesByConvId: {},
    typingByConvId: {},
    onlineUserIds: {},
  },
  reducers: {
    setConversations(state, action) {
      state.conversations = action.payload;
    },
    addMessage(state, action) {
      const msg = action.payload;
      if (!state.messagesByConvId[msg.conversation]) state.messagesByConvId[msg.conversation] = [];
      state.messagesByConvId[msg.conversation].push(msg);
    },
    setMessages(state, action) {
      const { conversationId, messages } = action.payload;
      state.messagesByConvId[conversationId] = messages;
    },
    typingUpdate(state, action) {
      const { conversationId, userId, typing } = action.payload;
      state.typingByConvId[conversationId] = { ...(state.typingByConvId[conversationId] || {}), [userId]: typing };
    },
    presenceUpdate(state, action) {
      const { userId, online } = action.payload;
      state.onlineUserIds[userId] = online;
    },
  },
});

export const { setConversations, addMessage, setMessages, typingUpdate, presenceUpdate } = chatSlice.actions;
export default chatSlice.reducer;
