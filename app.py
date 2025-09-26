from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
from flask_socketio import SocketIO, emit, join_room, leave_room
import openai
import json
import os
from dotenv import load_dotenv
import time
import random
import string

# Load environment variables
load_dotenv()

app = Flask(__name__)
app.config['SECRET_KEY'] = 'your-secret-key-here'
CORS(app)
socketio = SocketIO(app, cors_allowed_origins="*")

# Simple storage for game rooms (in production, use a database)
game_rooms = {}
player_data = {}

# No longer using NLTK for tokenization

class SimpleQuizGenerator:
    def __init__(self):
        # Get API key
        self.api_key = os.getenv('OPENAI_API_KEY')
        openai.api_key = self.api_key
    
    def generate_quiz(self, notes_text, num_questions=10):
        """Generate quiz questions from notes text in a single API call"""
        if not self.api_key:
            print("No API key found")
            return {"error": "Need OpenAI API key. Check your .env file."}
        
        if len(notes_text.strip()) < 50:
            return {"error": "Notes too short. Please write more."}
        
        # Simple prompt to get all questions at once
        prompt = f"""Create exactly {num_questions} multiple choice questions from this text:

{notes_text}

REQUIREMENTS:
- Each question must have exactly 4 answer options
- Mark the correct answer with its index (0, 1, 2, or 3)
- Make questions clear and specific
- Base all questions on the provided text
- Cover different parts of the text

Return ONLY this JSON format:
{{
  "questions": [
    {{
      "question": "What is the main concept discussed?",
      "options": ["First option", "Second option", "Third option", "Fourth option"],
      "correct": 0
    }}
  ]
}}"""

        try:
            print(f"Making OpenAI request for {num_questions} questions...")
            
            response = openai.ChatCompletion.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": "Generate quiz questions. Return only valid JSON with no additional text."},
                    {"role": "user", "content": prompt}
                ],
                max_tokens=2000,  # Increased for more questions
                temperature=0.7
            )
            
            gpt_response = response.choices[0].message.content.strip()
            print(f"Got response from OpenAI: {len(gpt_response)} characters")
            
            questions = self.parse_gpt_response(gpt_response)
            print(f"Parsed {len(questions)} questions successfully")
            
            if len(questions) < num_questions:
                print(f"Warning: Only got {len(questions)} questions out of {num_questions} requested")
            
            return {"questions": questions}
            
        except Exception as e:
            print(f"Error generating quiz: {e}")
            return {"error": "Something went wrong. Try again."}
    
    def parse_gpt_response(self, gpt_response):
        """Turn GPT's response into quiz questions"""
        try:
            # Find the JSON part
            start = gpt_response.find('{')
            end = gpt_response.rfind('}') + 1
            
            if start == -1 or end == 0:
                print("No JSON found in response")
                return []
            
            json_text = gpt_response[start:end]
            data = json.loads(json_text)
            
            # Check if we have questions
            if "questions" not in data:
                print("No 'questions' key in response")
                return []
            
            # Clean up each question
            clean_questions = []
            for q in data["questions"]:
                # Make sure question has all parts
                if "question" in q and "options" in q and "correct" in q:
                    # Make sure we have exactly 4 options
                    if len(q["options"]) == 4:
                        # Make sure correct answer is valid (0, 1, 2, or 3)
                        correct_index = q["correct"]
                        if correct_index not in [0, 1, 2, 3]:
                            correct_index = 0
                        
                        clean_questions.append({
                            "question": q["question"],
                            "options": q["options"],
                            "correct": correct_index
                        })
            
            return clean_questions
            
        except Exception as e:
            print(f"Error parsing GPT response: {e}")
            return []

# Create the quiz maker
quiz_maker = SimpleQuizGenerator()

def generate_room_code():
    """Generate a simple 6-character room code"""
    return ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/room/<room_code>')
def join_room_page(room_code):
    return render_template('room.html', room_code=room_code)

@app.route('/test-quiz', methods=['POST'])
def test_quiz():
    """Test endpoint to debug quiz generation"""
    try:
        data = request.get_json()
        notes = data.get('notes', '')
        
        if not notes:
            return jsonify({"error": "Please provide some notes"}), 400
        
        print(f"Testing quiz generation with notes: {notes[:100]}...")
        
        # Make a small quiz for testing
        quiz_result = quiz_maker.generate_quiz(notes, 3)
        
        return jsonify(quiz_result)
    
    except Exception as e:
        print(f"Test error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

@app.route('/generate-quiz', methods=['POST'])
def generate_quiz():
    """Generate quiz for solo mode"""
    try:
        # Get the notes from the request
        data = request.get_json()
        notes = data.get('notes', '')
        
        if not notes:
            return jsonify({"error": "Please provide some notes"}), 400
        
        print(f"Generating solo quiz with notes: {notes[:100]}...")
        
        # Generate the quiz (default 10 questions)
        quiz_result = quiz_maker.generate_quiz(notes, 10)
        
        if "error" in quiz_result:
            print(f"Quiz generation error: {quiz_result}")
            return jsonify(quiz_result), 400
        
        print(f"Solo quiz generated successfully with {len(quiz_result['questions'])} questions")
        
        return jsonify(quiz_result)
    
    except Exception as e:
        print(f"Error generating solo quiz: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": "Something went wrong"}), 500

@app.route('/create-room', methods=['POST'])
def create_room():
    try:
        # Get the notes from the request
        data = request.get_json()
        notes = data.get('notes', '')
        
        if not notes:
            return jsonify({"error": "Please provide some notes"}), 400
        
        print(f"Creating room with notes: {notes[:100]}...")
        
        # Make the quiz (default 10 questions)
        quiz_result = quiz_maker.generate_quiz(notes, 10)
        
        if "error" in quiz_result:
            print(f"Quiz generation error: {quiz_result}")
            return jsonify(quiz_result), 400
        
        print(f"Quiz generated successfully with {len(quiz_result['questions'])} questions")
        
        # Create a new room
        room_code = generate_room_code()
        game_rooms[room_code] = {
            'quiz': quiz_result['questions'],
            'players': [],
            'status': 'waiting',  # waiting, playing, finished
            'current_question': 0,
            'start_time': None
        }
        
        print(f"Room {room_code} created successfully")
        
        return jsonify({
            'room_code': room_code,
            'quiz_ready': True,
            'question_count': len(quiz_result['questions'])
        })
    
    except Exception as e:
        print(f"Error creating room: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": "Something went wrong"}), 500

# Socket.IO events for real-time game
@socketio.on('join_game')
def handle_join_game(data):
    room_code = data['room_code']
    player_name = data['player_name']
    
    if room_code not in game_rooms:
        emit('error', {'message': 'Room not found'})
        return
    
    room = game_rooms[room_code]
    
    if len(room['players']) >= 2:
        emit('error', {'message': 'Room is full'})
        return
    
    # Add player to room
    player_id = request.sid
    player_info = {
        'id': player_id,
        'name': player_name,
        'score': 0,
        'answers': [],
        'current_question': 0,
        'finished': False,
        'finish_time': None
    }
    
    room['players'].append(player_info)
    player_data[player_id] = {'room_code': room_code, 'name': player_name}
    
    join_room(room_code)
    
    # Tell everyone in the room about the new player
    emit('player_joined', {
        'player_name': player_name,
        'players_count': len(room['players'])
    }, room=room_code)
    
    # If we have 2 players, start the game
    if len(room['players']) == 2:
        room['status'] = 'playing'
        room['start_time'] = time.time()
        
        # Debug: Print quiz data being sent
        print(f"Starting game in room {room_code}")
        print(f"Quiz has {len(room['quiz'])} questions")
        if room['quiz']:
            print(f"First question: {room['quiz'][0]}")
            print(f"First question options: {room['quiz'][0].get('options', 'NO OPTIONS FOUND')}")
        
        # Send the entire quiz to both players so they can go at their own pace
        game_data = {
            'quiz': room['quiz'],
            'total_questions': len(room['quiz'])
        }
        
        print(f"Sending game_start event with data: {json.dumps(game_data, indent=2)}")
        
        emit('game_start', game_data, room=room_code)

@socketio.on('submit_answer')
def handle_submit_answer(data):
    player_id = request.sid
    
    if player_id not in player_data:
        return
    
    room_code = player_data[player_id]['room_code']
    room = game_rooms[room_code]
    
    # Find the player
    player = None
    for p in room['players']:
        if p['id'] == player_id:
            player = p
            break
    
    if not player or player['finished']:
        return
    
    # Record the answer
    question_index = data['question_number'] - 1
    selected_answer = data['selected_answer']
    correct_answer = room['quiz'][question_index]['correct']
    
    # Check if answer is correct
    is_correct = selected_answer == correct_answer
    if is_correct:
        player['score'] += 1
    
    player['answers'].append({
        'question': question_index,
        'selected': selected_answer,
        'correct': correct_answer,
        'is_correct': is_correct
    })
    
    # Move to next question
    player['current_question'] += 1
    
    # Notify other players about this player's progress
    emit('opponent_progress', {
        'player_name': player['name'],
        'question_number': player['current_question']
    }, room=room_code, include_self=False)
    
    # Check if player finished all questions
    if player['current_question'] >= len(room['quiz']):
        player['finished'] = True
        player['finish_time'] = time.time() - room['start_time']
        
        # Tell the other player that this player finished
        emit('player_finished', {
            'player_name': player['name']
        }, room=room_code, include_self=False)
        
        # Check if both players finished
        finished_players = [p for p in room['players'] if p['finished']]
        
        if len(finished_players) == 2:
            # Game over - determine winner
            room['status'] = 'finished'
            
            p1, p2 = room['players']
            
            if p1['score'] > p2['score']:
                winner = p1
            elif p2['score'] > p1['score']:
                winner = p2
            else:
                # Tie - use time as tiebreaker
                winner = p1 if p1['finish_time'] < p2['finish_time'] else p2
            
            emit('game_over', {
                'winner': winner['name'],
                'player1': {
                    'name': p1['name'],
                    'score': p1['score'],
                    'time': round(p1['finish_time'], 1),
                    'answers': p1['answers']
                },
                'player2': {
                    'name': p2['name'],
                    'score': p2['score'],
                    'time': round(p2['finish_time'], 1),
                    'answers': p2['answers']
                },
                'quiz': room['quiz']  # Send quiz data for question details
            }, room=room_code)

@socketio.on('player_timeout')
def handle_player_timeout(data):
    """Handle when a player runs out of time"""
    player_id = request.sid
    
    if player_id not in player_data:
        return
    
    room_code = player_data[player_id]['room_code']
    room = game_rooms[room_code]
    
    # Find the player
    player = None
    for p in room['players']:
        if p['id'] == player_id:
            player = p
            break
    
    if not player or player['finished']:
        return
    
    # Mark player as finished due to timeout
    player['finished'] = True
    player['finish_time'] = time.time() - room['start_time']
    
    # Tell the other player that this player timed out
    emit('player_finished', {
        'player_name': player['name'],
        'reason': 'timeout'
    }, room=room_code, include_self=False)
    
    # Check if both players finished
    finished_players = [p for p in room['players'] if p['finished']]
    
    if len(finished_players) == 2:
        # Game over - determine winner
        room['status'] = 'finished'
        
        p1, p2 = room['players']
        
        if p1['score'] > p2['score']:
            winner = p1
        elif p2['score'] > p1['score']:
            winner = p2
        else:
            # Tie - use time as tiebreaker
            winner = p1 if p1['finish_time'] < p2['finish_time'] else p2
        
        emit('game_over', {
            'winner': winner['name'],
            'player1': {
                'name': p1['name'],
                'score': p1['score'],
                'time': round(p1['finish_time'], 1),
                'answers': p1['answers']
            },
            'player2': {
                'name': p2['name'],
                'score': p2['score'],
                'time': round(p2['finish_time'], 1),
                'answers': p2['answers']
            },
            'quiz': room['quiz']  # Send quiz data for question details
        }, room=room_code)

@socketio.on('disconnect')
def handle_disconnect():
    player_id = request.sid
    
    if player_id in player_data:
        room_code = player_data[player_id]['room_code']
        player_name = player_data[player_id]['name']
        
        if room_code in game_rooms:
            # Remove player from room
            room = game_rooms[room_code]
            room['players'] = [p for p in room['players'] if p['id'] != player_id]
            
            # Notify other players
            emit('player_left', {
                'player_name': player_name
            }, room=room_code)
            
            # If room is empty, delete it
            if len(room['players']) == 0:
                del game_rooms[room_code]
        
        del player_data[player_id]

if __name__ == '__main__':
    socketio.run(app, debug=True, port=5000)