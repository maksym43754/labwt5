from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
# Дозволяємо запити з усіх джерел (важливо для React)
CORS(app)

# Наші "база даних" у пам'яті
items = [
    {
        "id": 1,
        "name": "Діамант",
        "price": 50000,
        "carats": 1.5,
        "image": "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/Diamond_Gemstone.jpg/800px-Diamond_Gemstone.jpg",
        "description": "Найтвердіший та найдорожчий коштовний камінь."
    },
    {
        "id": 2,
        "name": "Рубін",
        "price": 20000,
        "carats": 2.0,
        "image": "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a8/Ruby_gem.JPG/800px-Ruby_gem.JPG",
        "description": "Червоний різновид корунду."
    },
    {
        "id": 3,
        "name": "Смарагд",
        "price": 15000,
        "carats": 0.9,
        "image": "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f6/Emerald_Gemstone.jpg/800px-Emerald_Gemstone.jpg",
        "description": "Дорогоцінний камінь зеленого кольору."
    }
]

# 1. GET - Отримати всі товари + ПОШУК + СОРТУВАННЯ
@app.route('/items', methods=['GET'])
def get_items():
    # 1. Беремо базовий список
    result_items = items.copy() # Робимо копію, щоб не ламати оригінальний порядок

    # 2. Перевіряємо пошук (Search)
    search_query = request.args.get('search')
    if search_query:
        result_items = [item for item in result_items if search_query.lower() in item['name'].lower()]

    # 3. Перевіряємо сортування (Sort) - ЦЕ ТЕ, ЩО МИ ДОДАЛИ
    sort_order = request.args.get('sort') # Отримуємо 'asc' або 'desc'
    
    if sort_order == 'asc':
        # Сортуємо від меншого до більшого за ціною
        result_items = sorted(result_items, key=lambda x: x['price'])
    elif sort_order == 'desc':
        # Сортуємо від більшого до меншого (reverse=True)
        result_items = sorted(result_items, key=lambda x: x['price'], reverse=True)

    # 4. Повертаємо результат
    return jsonify(result_items)

# 2. GET - Отримати один товар за ID
@app.route('/items/<int:item_id>', methods=['GET'])
def get_item(item_id):
    item = next((item for item in items if item['id'] == item_id), None)
    if item:
        return jsonify(item)
    return jsonify({"error": "Item not found"}), 404

# 3. POST - Додати новий товар
@app.route('/items', methods=['POST'])
def add_item():
    new_item = request.json
    # Генеруємо новий ID
    new_id = items[-1]['id'] + 1 if items else 1
    new_item['id'] = new_id
    items.append(new_item)
    return jsonify(new_item), 201

# 4. PUT - Оновити товар
@app.route('/items/<int:item_id>', methods=['PUT'])
def update_item(item_id):
    item = next((item for item in items if item['id'] == item_id), None)
    if not item:
        return jsonify({"error": "Item not found"}), 404
    
    data = request.json
    item.update(data)
    return jsonify(item)

# 5. DELETE - Видалити товар
@app.route('/items/<int:item_id>', methods=['DELETE'])
def delete_item(item_id):
    global items
    items = [item for item in items if item['id'] != item_id]
    return jsonify({"message": "Item deleted"})

if __name__ == '__main__':
    app.run(debug=True, port=5000)