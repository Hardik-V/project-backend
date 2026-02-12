import express, { json, Request, Response } from 'express';
import { validateSession, urlBuilder } from './helpers';
import { clear, clearServer } from './other';
import { echo } from './newecho';
import morgan from 'morgan';
import config from './config.json';
import cors from 'cors';
import YAML from 'yaml';
import sui from 'swagger-ui-express';
import fs from 'fs';
import path from 'path';
import process from 'process';

import request from 'sync-request-curl';

import {
  adminAuthRegister, adminAuthLogin, adminUserDetails, adminUserDetailsUpdate,
  adminUserPasswordUpdate, adminAuthLogout
} from './auth';
import {
  adminQuizCreate, adminQuizDescriptionUpdate, adminQuizInfoV1, adminQuizInfoV2, adminQuizList,
  adminQuizNameUpdate, adminQuizTransferV1, adminQuizTransferV2, adminQuizThumbnail,
  adminQuizRemoveV1, adminQuizRemoveV2
} from './quiz';
import {
  adminQuizQuestionCreate, adminQuizQuestionCreateV2, adminQuizQuestionSuggestion,
  adminQuizQuestionUpdateV1, adminQuizQuestionUpdateV2, adminQuizQuestionRemove,
  adminQuizQuestionMove, getQuestionInfo
} from './question';
import {
  adminGameStart, adminGameStatus, adminGameUpdate, adminViewQuizActiveGames,
  adminGetGameResults, adminGetPlayerResults
} from './game';
import {
  playerAnswerSubmission,
  playerGameJoin
} from './player';
import { errorHandlerCallback } from './error';
import { getData } from './dataStore';
import { playerStatus } from './player';

const DATA_LOCATION = 'data.json';
export const HUGGINGFACE_API_TOKEN = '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';

// Set up web app
const app = express();
// Use middleware that allows us to access the JSON body of requests
app.use(json());
// Use middleware that allows for access from other domains
app.use(cors());
// for logging errors (print to terminal)
app.use(morgan('dev'));
// for producing the docs that define the API
const file = fs.readFileSync(path.join(process.cwd(), 'swagger.yaml'), 'utf8');
app.get('/', (req: Request, res: Response) => res.redirect('/docs'));
app.use('/docs', sui.serve, sui.setup(YAML.parse(file),
  { swaggerOptions: { docExpansion: config.expandDocs ? 'full' : 'list' } }));

const PORT: number = parseInt(process.env.PORT || config.port);
const HOST: string = process.env.IP || '127.0.0.1';

// ====================================================================
//  ================= WORK IS DONE BELOW THIS LINE ===================
// ====================================================================

/**
 * Saves database to local storage
 */
const saveDatabase = () =>
  fs.writeFileSync(path.join(process.cwd(), DATA_LOCATION), JSON.stringify(getData(), null, 2));

/**
 * Loads database from local storage
 */
const loadDatabase = () => {
  const data = getData();
  const file = JSON.parse(fs.readFileSync(path.join(process.cwd(), DATA_LOCATION), 'utf-8'));

  data.users = file.users;
  data.quizzes = file.quizzes;
  data.sessions = file.sessions;
  clearServer();
};

if (!fs.existsSync(path.join(process.cwd(), DATA_LOCATION))) saveDatabase();
loadDatabase();

/**
 * Converts session to userId if it exists, otherwise return -1
 *
 * @param {string} session - The session ID of the supposed user
 *
 * @returns {number} - userId or -1
 */
const sessionToUserId = (session: string): number =>
  validateSession(session) + 1 ? validateSession(session) : -1;

// Example get request
app.get('/echo', (req: Request, res: Response) => {
  const result = echo(req.query.echo as string);
  if ('error' in result) {
    res.status(400);
  }

  return res.json(result);
});

app.post(urlBuilder('/auth/register'), (req: Request, res: Response) => {
  const { email, password, nameFirst, nameLast } = req.body;

  errorHandlerCallback(res, () => {
    const result = adminAuthRegister(email, password, nameFirst, nameLast);
    saveDatabase();

    const { sessionId: session } = result;
    return res.json({ session });
  });
});

app.post(urlBuilder('/auth/login'), (req: Request, res: Response) => {
  const { email, password } = req.body;

  errorHandlerCallback(res, () => {
    const result = adminAuthLogin(email, password);
    saveDatabase();

    const { sessionId: session } = result;
    return res.json({ session });
  });
});

app.get(urlBuilder('/user/details'), (req: Request, res: Response) => {
  const session = req.header('session');

  errorHandlerCallback(res, () => {
    const result = adminUserDetails(session, sessionToUserId(session));

    return res.json(result);
  });
});

app.put(urlBuilder('/user/details'), (req: Request, res: Response) => {
  const session = req.header('session');
  const body = req.body;

  errorHandlerCallback(res, () => {
    const result = adminUserDetailsUpdate(session, sessionToUserId(session), body.email,
      body.nameFirst, body.nameLast);
    saveDatabase();

    return res.json(result);
  });
});

app.put(urlBuilder('/user/password'), (req: Request, res: Response) => {
  const session = req.header('session');
  const body = req.body;

  errorHandlerCallback(res, () => {
    const result = adminUserPasswordUpdate(
      session,
      sessionToUserId(session),
      body.oldPassword,
      body.newPassword
    );
    saveDatabase();

    return res.json(result);
  });
});

app.get(urlBuilder('/quiz/list'), (req: Request, res: Response) => {
  const session = req.header('session');

  errorHandlerCallback(res, () => {
    const result = adminQuizList(session, sessionToUserId(session));

    return res.json(result);
  });
});

app.post(urlBuilder('/quiz'), (req: Request, res: Response) => {
  const session = req.header('session');
  const { name, description } = req.body;

  return errorHandlerCallback(res, () => {
    const { quizId } = adminQuizCreate(
      session,
      sessionToUserId(session),
      name,
      description
    );
    saveDatabase();

    return res.json({ quizId });
  });
});

app.delete(urlBuilder('/quiz/:quizId'), (req: Request, res: Response) => {
  const session = req.header('session');
  const quizId = parseInt(req.params.quizId);

  errorHandlerCallback(res, () => {
    const result = adminQuizRemoveV1(session, sessionToUserId(session), quizId);
    saveDatabase();

    return res.json(result);
  });
});

app.delete(urlBuilder('/quiz/:quizId', 2), (req: Request, res: Response) => {
  const session = req.header('session');
  const quizId = parseInt(req.params.quizId);

  errorHandlerCallback(res, () => {
    const result = adminQuizRemoveV2(session, sessionToUserId(session), quizId);
    saveDatabase();

    return res.json(result);
  });
});

app.get(urlBuilder('/quiz/:quizId'), (req: Request, res: Response) => {
  const session = req.header('session');
  const quizId = parseInt(req.params.quizId);

  errorHandlerCallback(res, () => {
    const result = adminQuizInfoV1(session, sessionToUserId(session), quizId);
    return res.json(result);
  });
});

app.get(urlBuilder('/quiz/:quizId', 2), (req: Request, res: Response) => {
  const session = req.header('session');
  const quizId = parseInt(req.params.quizId);

  errorHandlerCallback(res, () => {
    const result = adminQuizInfoV2(session, sessionToUserId(session), quizId);
    return res.json(result);
  });
});

app.put(urlBuilder('/quiz/:quizId/name'), (req: Request, res: Response) => {
  const session = req.header('session');
  const { name } = req.body;
  const quizId = parseInt(req.params.quizId);

  errorHandlerCallback(res, () => {
    const result = adminQuizNameUpdate(
      session,
      sessionToUserId(session),
      quizId,
      name
    );

    saveDatabase();
    return res.json(result);
  });
});

app.put(urlBuilder('/quiz/:quizId/description'), (req: Request, res: Response) => {
  const session = req.header('session');
  const body = req.body;
  const quizId = parseInt(req.params.quizId);

  errorHandlerCallback(res, () => {
    const result = adminQuizDescriptionUpdate(
      session,
      sessionToUserId(session),
      quizId,
      body.description
    );
    saveDatabase();

    return res.json(result);
  });
});

app.delete(urlBuilder('/clear'), (req: Request, res: Response) => {
  const result = clear();
  saveDatabase();

  return res.json(result);
});

app.post(urlBuilder('/auth/logout'), (req: Request, res: Response) => {
  const session = req.header('session');

  errorHandlerCallback(res, () => {
    const result = adminAuthLogout(session);
    saveDatabase();

    return res.json(result);
  });
});

app.post(urlBuilder('/quiz/:quizId/transfer', 2), (req: Request, res: Response) => {
  const session = req.header('session');
  const quizId = parseInt(req.params.quizId);
  const body = req.body;

  errorHandlerCallback(res, () => {
    const result = adminQuizTransferV2(session, sessionToUserId(session), quizId, body.userEmail);
    saveDatabase();
    return res.json(result);
  });
});

app.post(urlBuilder('/quiz/:quizId/transfer'), (req: Request, res: Response) => {
  const session = req.header('session');
  const quizId = parseInt(req.params.quizId);
  const body = req.body;

  errorHandlerCallback(res, () => {
    const result = adminQuizTransferV1(session, sessionToUserId(session), quizId, body.userEmail);
    saveDatabase();
    return res.json(result);
  });
});

app.post(urlBuilder('/quiz/:quizId/question'), (req: Request, res: Response) => {
  const session = req.header('session');
  const body = req.body.questionBody;
  const quizId = parseInt(req.params.quizId);

  errorHandlerCallback(res, () => {
    const result = adminQuizQuestionCreate(session, sessionToUserId(session), quizId, body);
    saveDatabase();

    return res.json(result);
  });
});

app.post(urlBuilder('/quiz/:quizId/question', 2), (req: Request, res: Response) => {
  const session = req.header('session');
  const body = req.body.questionBody;
  const quizId = parseInt(req.params.quizId);

  errorHandlerCallback(res, () => {
    const result = adminQuizQuestionCreateV2(session, sessionToUserId(session), quizId, body);
    saveDatabase();

    return res.json(result);
  });
});

app.get(urlBuilder('/quiz/:quizId/question/suggestion'), (req: Request, res: Response) => {
  const session = req.header('session');
  const quizId = parseInt(req.params.quizId);

  errorHandlerCallback(res, () => {
    const result = adminQuizQuestionSuggestion(session, sessionToUserId(session), quizId);

    return res.json(result);
  });
});

app.put(urlBuilder('/quiz/:quizId/question/:questionId'), (req: Request, res: Response) => {
  const session = req.header('session');
  const body = req.body.questionBody;
  const quizId = parseInt(req.params.quizId);
  const questionId = parseInt(req.params.questionId);

  errorHandlerCallback(res, () => {
    const result = adminQuizQuestionUpdateV1(session,
      sessionToUserId(session), quizId, questionId, body
    );
    saveDatabase();

    return res.json(result);
  });
});

app.put(urlBuilder('/quiz/:quizId/question/:questionId', 2), (req: Request, res: Response) => {
  const session = req.header('session');
  const body = req.body.questionBody;
  const quizId = parseInt(req.params.quizId);
  const questionId = parseInt(req.params.questionId);

  errorHandlerCallback(res, () => {
    const result = adminQuizQuestionUpdateV2(session,
      sessionToUserId(session), quizId, questionId, body
    );
    saveDatabase();

    return res.json(result);
  });
});

app.delete(urlBuilder('/quiz/:quizId/question/:questionId'), (req: Request, res: Response) => {
  const session = req.header('session');
  const quizId = parseInt(req.params.quizId);
  const questionId = parseInt(req.params.questionId);

  errorHandlerCallback(res, () => {
    const result = adminQuizQuestionRemove(session,
      sessionToUserId(session), quizId, questionId
    );
    saveDatabase();

    return res.json(result);
  });
});

app.put(urlBuilder('/quiz/:quizId/question/:questionId/move'), (req: Request, res: Response) => {
  const session = req.header('session');
  const quizId = parseInt(req.params.quizId);
  const questionId = parseInt(req.params.questionId);
  const newPosition: number = parseInt(req.body.newPosition);

  errorHandlerCallback(res, () => {
    const result = adminQuizQuestionMove(session, sessionToUserId(session), quizId, questionId,
      newPosition);
    saveDatabase();

    return res.json(result);
  });
});

app.put(urlBuilder('/quiz/:quizId/thumbnail'), (req: Request, res: Response) => {
  const session = req.header('session');
  const quizId = parseInt(req.params.quizId);
  const thumbnailUrl: string = req.body.thumbnailUrl;

  errorHandlerCallback(res, () => {
    const result = adminQuizThumbnail(session, sessionToUserId(session), quizId,
      { thumbnailUrl });
    saveDatabase();

    return res.json(result);
  });
});

app.get(urlBuilder('/quiz/:quizId/games'), (req: Request, res: Response) => {
  const session = req.header('session');
  const quizId = parseInt(req.params.quizId);
  const userId = sessionToUserId(session);

  errorHandlerCallback(res, () => {
    const result = adminViewQuizActiveGames(session, userId, quizId);

    return res.json(result);
  });
});

app.post(urlBuilder('/quiz/:quizId/game/start'), (req: Request, res: Response) => {
  const session = req.header('session');
  const quizId = parseInt(req.params.quizId);
  const autoStartNum: number = parseInt(req.body.autoStartNum);

  errorHandlerCallback(res, () => {
    const result = adminGameStart(session, sessionToUserId(session), quizId,
      { autoStartNum });
    saveDatabase();

    return res.json(result);
  });
});

app.put(urlBuilder('/quiz/:quizId/game/:gameId'), (req: Request, res: Response) => {
  const session = req.header('session');
  const quizId = parseInt(req.params.quizId);
  const gameId = parseInt(req.params.gameId);
  const action: string = req.body.action;

  errorHandlerCallback(res, () => {
    const result = adminGameUpdate(session, sessionToUserId(session), quizId, gameId, action);
    saveDatabase();

    return res.json(result);
  });
});

app.get(urlBuilder('/quiz/:quizid/game/:gameid'), (req: Request, res: Response) => {
  const session = req.header('session');
  const quizId = parseInt(req.params.quizid);
  const gameId = parseInt(req.params.gameid);

  errorHandlerCallback(res, () => {
    const result = adminGameStatus(session, sessionToUserId(session), quizId, gameId);
    saveDatabase();

    return res.json(result);
  });
});

app.post(urlBuilder('/player/join'), (req: Request, res: Response) => {
  const gameId = parseInt(req.body.gameId);
  const playerName: string = req.body.playerName;

  errorHandlerCallback(res, () => {
    const result = playerGameJoin(gameId, playerName);
    saveDatabase();

    return res.json(result);
  });
});

app.get(urlBuilder('/player/:playerid/question/:questionposition'),
  (req: Request, res: Response) => {
    const playerId = parseInt(req.params.playerid);
    const questionPosition = parseInt(req.params.questionposition);

    errorHandlerCallback(res, () => {
      const result = getQuestionInfo(playerId, questionPosition);
      saveDatabase();

      return res.json(result);
    });
  });

app.get(urlBuilder('/player/:playerid'), (req: Request, res: Response) => {
  const playerId = parseInt(req.params.playerid);

  errorHandlerCallback(res, () => {
    const result = playerStatus(playerId);

    return res.json(result);
  });
});

app.put(urlBuilder('/player/:playerid/question/:questionposition/answer'),
  (req: Request, res: Response) => {
    const answerIds = req.body.answerIds;
    const playerId = parseInt(req.params.playerid);
    const questionPosition = parseInt(req.params.questionposition);

    errorHandlerCallback(res, () => {
      const result = playerAnswerSubmission(answerIds, playerId, questionPosition);
      saveDatabase();

      return res.json(result);
    });
  }
);

app.get(urlBuilder('/quiz/:quizid/game/:gameid/results'),
  (req: Request, res: Response) => {
    const quizId = parseInt(req.params.quizid);
    const gameId = parseInt(req.params.gameid);
    const session = req.header('session');

    errorHandlerCallback(res, () => {
      const result = adminGetGameResults(session, sessionToUserId(session), quizId, gameId);
      saveDatabase();

      return res.json(result);
    });
  }
);

app.get(urlBuilder('/player/:playerid/results'),
  (req: Request, res: Response) => {
    const playerId = parseInt(req.params.playerid);

    errorHandlerCallback(res, () => {
      const result = adminGetPlayerResults(playerId);
      saveDatabase();

      return res.json(result);
    });
  }
);

/**
  * returns an LLM generated question from a quiz name and description
  *
  * @param {string} name - Name of the quiz
  * @param {string} description - Description of the quiz
  *
  * @returns { question: string } - generated question
  */
export function requestLlmSuggestion(name: string, description: string) {
  const inputText = `Generate a meaningful and contextually relevant multiple-choice quiz question 
  for a quiz named '${name}' with the description: '${description}'. The response should 
  only contain the four choices and the answer without explanation`;

  // while `requestBuilder` is more succinct, the Huggingface API is down so we can't be certain
  // it'll work as intended
  const response = request('POST',
    'https://api-inference.huggingface.co/models/google/gemma-2-2b-it', {
      headers: {
        Authorization: `Bearer ${HUGGINGFACE_API_TOKEN}`,
        'Content-Type': 'application/json'
      },
      json: {
        inputs: inputText,
      }
    });

  const responseData = JSON.parse(response.body.toString());
  let generatedText = responseData[0].generated_text;

  if (generatedText.startsWith(inputText)) {
    generatedText = generatedText.slice(inputText.length);
  }

  return { question: generatedText };
}

// ====================================================================
//  ================= WORK IS DONE ABOVE THIS LINE ===================
// ====================================================================

app.use((req: Request, res: Response) => {
  const error = `
    Route not found - This could be because:
      0. You have defined routes below (not above) this middleware in server.ts
      1. You have not implemented the route ${req.method} ${req.path}
      2. There is a typo in either your test or server, e.g. /posts/list in one
         and, incorrectly, /post/list in the other
      3. You are using ts-node (instead of ts-node-dev) to start your server and
         have forgotten to manually restart to load the new changes
      4. You've forgotten a leading slash (/), e.g. you have posts/list instead
         of /posts/list in your server.ts or test file
  `;
  res.status(404).json({ error });
});

// start server
const server = app.listen(PORT, HOST, () => {
  // DO NOT CHANGE THIS LINE
  console.log(`⚡️ Server started on port ${PORT} at ${HOST}`);
});

// For coverage, handle Ctrl+C gracefully
process.on('SIGINT', () => {
  server.close(() => {
    console.log('Shutting down server gracefully.');
    process.exit();
  });
});
