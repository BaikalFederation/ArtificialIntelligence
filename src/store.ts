import MessageSlices  from "./ChatSlices";
import { configureStore } from "@reduxjs/toolkit";

export const store= configureStore({
    reducer: {messageState: MessageSlices}}
)

export type RootState= ReturnType<typeof store.getState>
export type AppDispatch= typeof store.dispatch